import { BookOpen, GraduationCap, HelpCircle, type LucideIcon } from "lucide-react";

export interface NavItem {
  path: string;
  label: string;
  icon?: LucideIcon;
}

export interface NavGroup {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

export const navigationGroups: NavGroup[] = [
  {
    label: "Resources",
    icon: BookOpen,
    items: [
      { path: "/guides", label: "Guides", icon: BookOpen },
      { path: "/trainings", label: "Trainings", icon: GraduationCap },
      { path: "/quizzes", label: "Quizzes", icon: HelpCircle },
    ],
  },
];

export const isPathActive = (currentPath: string, targetPath: string): boolean => {
  return currentPath === targetPath;
};

export const isPathInSection = (currentPath: string, targetPath: string): boolean => {
  return currentPath === targetPath || currentPath.startsWith(targetPath + "/");
};

export const isGroupActive = (currentPath: string, group: NavGroup): boolean => {
  return group.items.some((item) => isPathInSection(currentPath, item.path));
};
