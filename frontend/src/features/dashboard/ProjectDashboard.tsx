import { useQuery } from "@tanstack/react-query";
import { Users, BookOpen, FileQuestion, FileText, CheckCircle2 } from "lucide-react";
import { analyticsService } from "@/lib/services/analytics.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useAuth } from "@/shared/contexts/AuthContext";

export function ProjectDashboard() {
  const { currentProjectId } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ["analytics", "project", currentProjectId],
    queryFn: () => analyticsService.getProjectSummary(currentProjectId!),
    enabled: !!currentProjectId,
  });

  if (!currentProjectId) {
    return null;
  }

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center text-red-500 bg-red-500/10 rounded-xl border border-red-500/20">
        Failed to load project dashboard data.
      </div>
    );
  }

  const stats = data.data;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Project Dashboard</h2>
        <p className="text-muted-foreground mt-1">
          Overview of resources and engagement within this project.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Members"
          value={stats.members}
          icon={Users}
          color="text-blue-500"
          bgColor="bg-blue-500/10"
        />
        <StatCard
          title="Trainings"
          value={stats.trainings}
          icon={BookOpen}
          color="text-green-500"
          bgColor="bg-green-500/10"
        />
        <StatCard
          title="Quizzes"
          value={stats.quizzes}
          icon={FileQuestion}
          color="text-orange-500"
          bgColor="bg-orange-500/10"
        />
        <StatCard
          title="Guides"
          value={stats.guides}
          icon={FileText}
          color="text-purple-500"
          bgColor="bg-purple-500/10"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Project Activity</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center text-muted-foreground">
            <div className="flex flex-col items-center gap-2">
              <CheckCircle2 className="h-8 w-8 text-muted-foreground/50" />
              <p>Activity timeline will be displayed here</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bgColor }: any) {
  // Extract color base to create gradient (e.g. 'text-blue-500' -> 'from-blue-500/20 to-transparent')
  const colorMatch = color.match(/text-([a-z]+)-/);
  const colorBase = colorMatch ? colorMatch[1] : "primary";

  return (
    <Card className="relative overflow-hidden group hover:shadow-xl transition-all duration-300 border-border hover:border-primary/50 bg-card">
      {/* Background Gradient */}
      <div
        className={`absolute inset-0 bg-linear-to-br opacity-0 group-hover:opacity-10 transition-opacity duration-500 from-${colorBase}-500 to-transparent`}
      />

      {/* Animated Glowing Edge */}
      <div className="absolute top-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
        <CardTitle className="text-sm font-semibold tracking-wide text-muted-foreground">
          {title}
        </CardTitle>
        <div
          className={`p-2.5 rounded-xl ${bgColor} shadow-inner group-hover:scale-110 transition-transform duration-300`}
        >
          <Icon className={`h-5 w-5 ${color}`} />
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="text-4xl font-black text-foreground tracking-tighter group-hover:translate-x-1 transition-transform duration-300">
          {value}
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div>
        <Skeleton className="h-8 w-[250px] mb-2" />
        <Skeleton className="h-4 w-[350px]" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <Skeleton className="h-4 w-[100px]" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-[60px]" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
