import { Suspense } from "react";
import { getTasksByStatus } from "@/lib/actions/tasks";
import { getRooms } from "@/lib/actions/rooms";
import { Skeleton } from "@/components/ui/skeleton";
import { KanbanBoard } from "@/components/tasks/kanban-board";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export const metadata = {
  title: "Tasks | Interior Project Tracker",
};

function KanbanSkeleton() {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="shrink-0 w-72">
          <Skeleton className="h-8 w-24 mb-3" />
          {Array.from({ length: 3 }).map((_, j) => (
            <Skeleton key={j} className="h-24 w-full mb-2 rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}

async function TasksContent({ projectId }: { projectId: string }) {
  const [columns, rooms] = await Promise.all([
    getTasksByStatus(projectId),
    getRooms(projectId),
  ]);

  return (
    <KanbanBoard
      projectId={projectId}
      initialColumns={columns}
      rooms={rooms ?? []}
    />
  );
}

export default async function TasksPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground">
            Manage tasks with a Kanban board.
          </p>
        </div>
        <TaskFormDialog projectId={projectId} rooms={[]}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Task
          </Button>
        </TaskFormDialog>
      </div>

      <Suspense fallback={<KanbanSkeleton />}>
        <TasksContent projectId={projectId} />
      </Suspense>
    </div>
  );
}
