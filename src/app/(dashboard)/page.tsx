import { Suspense } from "react";
import Link from "next/link";
import { getProjects } from "@/lib/actions/projects";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PROJECT_STATUS_CONFIG } from "@/lib/constants";
import { formatCurrencyCompact } from "@/lib/utils/currency";
import { Plus, FolderOpen, MapPin } from "lucide-react";

export const metadata = {
  title: "Projects | Interior Project Tracker",
};

function ProjectCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-2/3" />
      </CardContent>
    </Card>
  );
}

function ProjectsListSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <ProjectCardSkeleton key={i} />
      ))}
    </div>
  );
}

async function ProjectsList() {
  const projects = await getProjects();

  if (!projects || projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-muted p-6 mb-4">
          <FolderOpen className="h-10 w-10 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">No projects yet</h3>
        <p className="text-muted-foreground mt-1 max-w-sm">
          Create your first project to start tracking your interior design work.
        </p>
        <Button asChild className="mt-6">
          <Link href="/projects/new">
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => {
        const statusConfig = PROJECT_STATUS_CONFIG[project.status as keyof typeof PROJECT_STATUS_CONFIG];
        const roomCount = (project.rooms as { count: number }[])?.[0]?.count ?? 0;

        // Sum budgets from work_categories
        const totalBudget = (project.work_categories as { estimated_budget: number }[])?.reduce(
          (sum: number, c: { estimated_budget: number }) => sum + (c.estimated_budget ?? 0),
          0
        ) ?? 0;

        // Sum expenses
        const totalSpent = (project.expenses as { amount: number }[])?.reduce(
          (sum: number, e: { amount: number }) => sum + (e.amount ?? 0),
          0
        ) ?? 0;

        return (
          <Link key={project.id} href={`/projects/${project.id}`}>
            <Card className="transition-colors hover:border-primary/30 hover:bg-muted/30 cursor-pointer h-full">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base line-clamp-1">
                    {project.name}
                  </CardTitle>
                  <Badge
                    variant="secondary"
                    className="shrink-0 text-xs"
                    style={{
                      backgroundColor: statusConfig?.color + "20",
                      color: statusConfig?.color,
                    }}
                  >
                    {statusConfig?.label ?? project.status}
                  </Badge>
                </div>
                {project.address && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                    <MapPin className="h-3 w-3" />
                    <span className="line-clamp-1">{project.address}</span>
                  </p>
                )}
              </CardHeader>
              <CardContent>
                {project.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                    {project.description}
                  </p>
                )}
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>{roomCount} room{roomCount !== 1 ? "s" : ""}</span>
                  {totalBudget > 0 && (
                    <>
                      <span className="text-border">|</span>
                      <span>Budget: {formatCurrencyCompact(totalBudget)}</span>
                    </>
                  )}
                  {totalSpent > 0 && (
                    <>
                      <span className="text-border">|</span>
                      <span>Spent: {formatCurrencyCompact(totalSpent)}</span>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

export default function ProjectsHomePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            All your interior design projects in one place.
          </p>
        </div>
        <Button asChild>
          <Link href="/projects/new">
            <Plus className="h-4 w-4 mr-2" />
            New Project
          </Link>
        </Button>
      </div>

      <Suspense fallback={<ProjectsListSkeleton />}>
        <ProjectsList />
      </Suspense>
    </div>
  );
}
