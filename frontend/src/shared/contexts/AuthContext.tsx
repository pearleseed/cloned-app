/* eslint-disable react/only-export-components */
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, LoginCredentials, authService, LoginResponse } from "@/lib/services";
import { toast } from "sonner";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<LoginResponse>;
  logout: () => void;
  currentProjectId: string | null;
  setCurrentProject: (projectId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentProjectId, setCurrentProjectIdState] = useState<string | null>(null);

  useEffect(() => {
    // Check for existing session in localStorage on mount
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("accessToken");
    const storedProjectId = localStorage.getItem("currentProjectId");

    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
        if (storedProjectId) {
          setCurrentProjectIdState(storedProjectId);
        }
      } catch (e) {
        console.error("Failed to parse stored user", e);
        localStorage.removeItem("user");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("currentProjectId");
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (credentials: LoginCredentials) => {
    try {
      const response = await authService.login(credentials);
      setUser(response.user);
      localStorage.setItem("accessToken", response.accessToken);
      localStorage.setItem("user", JSON.stringify(response.user));

      const projects = response.user.projects || [];
      if (projects.length === 1) {
        const singleProjectId = projects[0].id;
        localStorage.setItem("currentProjectId", singleProjectId);
        setCurrentProjectIdState(singleProjectId);
      } else {
        localStorage.removeItem("currentProjectId");
        setCurrentProjectIdState(null);
      }

      toast.success("Logged in successfully");
      return response;
    } catch (error) {
      console.error("Login failed", error);
      throw error;
    }
  };

  const logout = () => {
    setUser(null);
    setCurrentProjectIdState(null);
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    localStorage.removeItem("currentProjectId");
    toast.success("Logged out successfully");
  };

  const setCurrentProject = (projectId: string) => {
    setCurrentProjectIdState(projectId);
    localStorage.setItem("currentProjectId", projectId);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        currentProjectId,
        setCurrentProject,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
