import { Suspense } from "react";
import { Toaster } from "@/shared/components/ui/toaster";
import { Toaster as Sonner } from "@/shared/components/ui/sonner";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { ThemeProvider } from "@/shared/components";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  createBrowserRouter,
  RouterProvider,
  Outlet,
  useNavigation,
  ScrollRestoration,
} from "react-router-dom";
import { queryClient } from "@/lib/query-client";
import { routes } from "@/app/route-config";
import { LanguageProvider } from "@/shared/contexts/LanguageContext";

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" />
  </div>
);

const GlobalLoadingIndicator = () => {
  const navigation = useNavigation();
  if (navigation.state === "loading") {
    return (
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-primary/20">
        <div className="h-full bg-primary animate-pulse" style={{ width: "100%" }} />
      </div>
    );
  }
  return null;
};

const RootLayout = () => (
  <>
    <GlobalLoadingIndicator />
    <ScrollRestoration />
    <Suspense fallback={<LoadingFallback />}>
      <Outlet />
    </Suspense>
  </>
);

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    HydrateFallback: LoadingFallback,
    children: routes,
  },
]);

import { AuthProvider } from "@/shared/contexts/AuthContext";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <RouterProvider router={router} />
          </TooltipProvider>
        </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
