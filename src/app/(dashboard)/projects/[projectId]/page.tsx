import { Suspense } from "react";
import Link from "next/link";
import { getProject } from "@/lib/actions/projects";
import { getRooms } from "@/lib/actions/rooms";
import { getBudgetSummary } from "@/lib/actions/budget";
import { getTasks } from "@/lib/actions/tasks";
import { getSnags } from "@/lib/actions/snags";
import { getActivityLog } from "@/lib/actions/sharing";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PROJECT_STATUS_CONFIG } from "@/lib/constants";
import { formatCurrency, budgetPercentage, budgetHealthColor } from "@/lib/utils/currency";
import { formatRelativeTime } from "@/lib/utils";
import {
  Home,
  IndianRupee,
  ListTodo,
  AlertTriangle,
  Activity,
  ChevronRight,
} from "lucide-react";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  try {
    const project = await getProject(projectId);
    return { title: `${project.name} | Interior Project Tracker` };
  } catch {
    return { title: "Project | Interior Project Tracker" };
  }
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-1/3" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-20" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-7 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function ProjectDashboardContent({
  projectId,
}: {
  projectId: string;
}) {
  const [project, rooms, budget, tasks, snags, activity] = await Promise.all([
    getProject(projectId),
    getRooms(projectId),
    getBudgetSummary(projectId),
    getTasks(projectId),
    getSnags(projectId),
    getActivityLog(projectId, 10),
  ]);

  if (!project) notFound();

  const statusConfig = PROJECT_STATUS_CONFIG[project.status as keyof typeof PROJECT_STATUS_CONFIG];
  const budgetPct = budgetPercentage(budget.totalSpent, budget.totalBudget);
  const healthColor = budgetHealthColor(budgetPct);

  const openTasks = tasks?.filter(
    (t) => t.status !== "done"
  ).length ?? 0;

  const openSnags = snags?.filter(
    (s) => s.status !== "resolved"
  ).length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
          <Badge
            variant="secondary"
            style={{
              backgroundColor: statusConfig?.color + "20",
              color: statusConfig?.color,
            }}
          >
            {statusConfig?.label}
          </Badge>
        </div>
        {project.description && (
          <p className="text-muted-foreground">{project.description}</p>
        )}
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href={`/projects/${projectId}/rooms`}>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rooms
              </CardTitle>
              <Home className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{rooms?.length ?? 0}</div>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/projects/${projectId}/budget`}>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Budget Used
              </CardTitle>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{budgetPct}%</div>
              <Progress
                value={budgetPct}
                className="mt-2 h-2"
                style={
                  {
                    "--progress-color": healthColor,
                  } as React.CSSProperties
                }
              />
              <p className="text-xs text-muted-foreground mt-1">
                {formatCurrency(budget.totalSpent)} of{" "}
                {formatCurrency(budget.totalBudget)}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/projects/${projectId}/tasks`}>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Open Tasks
              </CardTitle>
              <ListTodo className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{openTasks}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {tasks?.length ?? 0} total
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/projects/${projectId}/snags`}>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Open Snags
              </CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{openSnags}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {snags?.length ?? 0} total
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Budget Breakdown + Activity side by side */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Budget by Category */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Budget by Category</CardTitle>
            <Link
              href={`/projects/${projectId}/budget`}
              className="text-sm text-primary hover:underline flex items-center"
            >
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {budget.categoryBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No budget categories yet.
              </p>
            ) : (
              budget.categoryBreakdown.slice(0, 5).map((cat) => (
                <div key={cat.id} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: cat.color || "#7C9A82" }}
                      />
                      {cat.name}
                    </span>
                    <span className="text-muted-foreground">
                      {cat.percentage}%
                    </span>
                  </div>
                  <Progress value={cat.percentage} className="h-1.5" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {!activity || activity.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No activity yet.
              </p>
            ) : (
              <div className="space-y-3">
                {activity.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 text-sm"
                  >
                    <Activity className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="line-clamp-1">
                        <span className="font-medium">
                          {(log.profiles as { full_name?: string })?.full_name ?? "Someone"}
                        </span>{" "}
                        {log.action}{" "}
                        {log.entity_type && (
                          <span className="text-muted-foreground">
                            {log.entity_type}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(log.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Room Grid */}
      {rooms && rooms.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Rooms</CardTitle>
            <Link
              href={`/projects/${projectId}/rooms`}
              className="text-sm text-primary hover:underline flex items-center"
            >
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.slice(0, 6).map((room) => (
                <Link
                  key={room.id}
                  href={`/projects/${projectId}/rooms/${room.id}`}
                >
                  <div className="rounded-lg border p-3 hover:border-primary/30 hover:bg-muted/30 transition-colors cursor-pointer">
                    <p className="font-medium text-sm">{room.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {room.room_type?.replace("_", " ")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default async function ProjectDashboardPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ProjectDashboardContent projectId={projectId} />
    </Suspense>
  );
}
