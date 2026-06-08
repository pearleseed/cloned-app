import { Check, ChevronsUpDown } from "lucide-react";
import { useAuth } from "@/shared/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Button } from "@/shared/components/ui/button";
import { useNavigate } from "react-router-dom";

export function ProjectSwitcher() {
  const { user, currentProjectId, setCurrentProject } = useAuth();
  const navigate = useNavigate();
  const projects = user?.projects || [];

  if (projects.length === 0) return null;

  const currentProject = projects.find((p) => p.id === currentProjectId);
  const displayName = currentProject?.name || "Select Project";

  const handleSelect = (projectId: string) => {
    setCurrentProject(projectId);
    navigate("/dashboard");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={false}
          className="w-[200px] justify-between"
        >
          {displayName}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[200px] p-0" align="start">
        <DropdownMenuLabel>Projects</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {projects.map((project) => (
          <DropdownMenuItem
            key={project.id}
            onSelect={() => handleSelect(project.id)}
            className="cursor-pointer"
          >
            <Check
              className={`mr-2 h-4 w-4 ${
                currentProjectId === project.id ? "opacity-100" : "opacity-0"
              }`}
            />
            {project.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
