import { useAuth } from "@/shared/contexts/AuthContext";
import { PageLayout } from "@/shared/layouts/PageLayout";
import { SystemDashboard } from "./SystemDashboard";
import { ProjectDashboard } from "./ProjectDashboard";
import { UserDashboard } from "./UserDashboard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { Layers, User as UserIcon, LayoutGrid } from "lucide-react";
import { motion, type Variants } from "framer-motion";

export default function DashboardPage() {
  const { user, currentProjectId } = useAuth();

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const hasProjectSelected = !!currentProjectId;

  // Animation variants
  const contentVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
  };

  return (
    <PageLayout>
      <div className="pb-10 max-w-7xl mx-auto space-y-8 animate-fade-in-up">
        {/* Header Section */}
        <div className="mb-8 space-y-2">
          <h1 className="text-3xl md:text-4xl font-black text-foreground tracking-tight">
            Dashboard
          </h1>
          <p className="text-muted-foreground font-medium text-sm md:text-base max-w-2xl">
            Welcome back! Monitor your academy performance and manage your active resources.
          </p>
        </div>

        {isSuperAdmin ? (
          <Tabs defaultValue="system" className="space-y-8">
            <TabsList className="flex w-full bg-muted p-1 rounded-lg border-none shadow-none">
              <TabsTrigger
                value="system"
                className="flex-1 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all duration-300 px-5 py-2 font-semibold"
              >
                <Layers className="h-4 w-4 mr-2" />
                System Admin
              </TabsTrigger>
              {hasProjectSelected && (
                <TabsTrigger
                  value="project"
                  className="flex-1 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all duration-300 px-5 py-2 font-semibold"
                >
                  <LayoutGrid className="h-4 w-4 mr-2" />
                  Project View
                </TabsTrigger>
              )}
              <TabsTrigger
                value="personal"
                className="flex-1 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all duration-300 px-5 py-2 font-semibold"
              >
                <UserIcon className="h-4 w-4 mr-2" />
                Personal
              </TabsTrigger>
            </TabsList>

            <TabsContent value="system" className="m-0 focus-visible:outline-none">
              <motion.div variants={contentVariants} initial="hidden" animate="visible">
                <SystemDashboard />
              </motion.div>
            </TabsContent>

            {hasProjectSelected && (
              <TabsContent value="project" className="m-0 focus-visible:outline-none">
                <motion.div variants={contentVariants} initial="hidden" animate="visible">
                  <ProjectDashboard />
                </motion.div>
              </TabsContent>
            )}

            <TabsContent value="personal" className="m-0 focus-visible:outline-none">
              <motion.div variants={contentVariants} initial="hidden" animate="visible">
                <UserDashboard />
              </motion.div>
            </TabsContent>
          </Tabs>
        ) : (
          <Tabs defaultValue={hasProjectSelected ? "project" : "personal"} className="space-y-8">
            <TabsList className="flex w-full bg-muted p-1 rounded-lg border-none shadow-none">
              {hasProjectSelected && (
                <TabsTrigger
                  value="project"
                  className="flex-1 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all duration-300 px-5 py-2 font-semibold"
                >
                  <LayoutGrid className="h-4 w-4 mr-2" />
                  Project View
                </TabsTrigger>
              )}
              <TabsTrigger
                value="personal"
                className="flex-1 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all duration-300 px-5 py-2 font-semibold"
              >
                <UserIcon className="h-4 w-4 mr-2" />
                Personal
              </TabsTrigger>
            </TabsList>

            {hasProjectSelected && (
              <TabsContent value="project" className="m-0 focus-visible:outline-none">
                <motion.div variants={contentVariants} initial="hidden" animate="visible">
                  <ProjectDashboard />
                </motion.div>
              </TabsContent>
            )}

            <TabsContent value="personal" className="m-0 focus-visible:outline-none">
              <motion.div variants={contentVariants} initial="hidden" animate="visible">
                <UserDashboard />
              </motion.div>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </PageLayout>
  );
}
