import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/shared/contexts/AuthContext";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { ScrollArea } from "@/shared/components/ui/scroll-area";
import { PageLayout } from "@/shared/layouts/PageLayout";

export default function ProjectSelectionPage() {
  const { user, setCurrentProject, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const projects = user?.projects || [];

  if (projects.length <= 1) {
    // If 1 or 0 projects, no need to show selection
    if (projects.length === 1) {
      setCurrentProject(projects[0].id);
    }
    return <Navigate to="/dashboard" replace />;
  }

  const handleSelectProject = (projectId: string) => {
    setCurrentProject(projectId);
    navigate("/dashboard", { replace: true });
  };

  return (
    <PageLayout showFooter={false}>
      <div className="flex-1 flex flex-col items-center justify-center pt-10 pb-20">
        <div className="w-full max-w-3xl px-4">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Select a Project</h1>
            <p className="text-muted-foreground mt-3 text-lg">
              Choose a project to access its dashboard and resources.
            </p>
          </div>

          <ScrollArea className="h-[440px] w-full rounded-xl border border-border/50 bg-card shadow-sm p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((project) => (
                <Card
                  key={project.id}
                  className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all group flex flex-col"
                  onClick={() => handleSelectProject(project.id)}
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="group-hover:text-primary transition-colors">
                      {project.name}
                    </CardTitle>
                    {project.description && (
                      <CardDescription className="line-clamp-2">
                        {project.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="mt-auto pt-4 flex justify-between items-center border-t border-border/40">
                    <span className="text-xs font-medium bg-secondary/50 text-secondary-foreground px-2 py-1 rounded-md">
                      Access Project
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="group-hover:bg-primary/10 group-hover:text-primary rounded-full h-8 w-8"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>
    </PageLayout>
  );
}
