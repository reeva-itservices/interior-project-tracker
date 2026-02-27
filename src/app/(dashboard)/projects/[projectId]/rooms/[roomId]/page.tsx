import { Suspense } from "react";
import Link from "next/link";
import { getRoom } from "@/lib/actions/rooms";
import { getTasks } from "@/lib/actions/tasks";
import { getDocuments } from "@/lib/actions/documents";
import { getSnags } from "@/lib/actions/snags";
import { getExpenses } from "@/lib/actions/budget";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ROOM_TYPE_CONFIG, TASK_STATUS_CONFIG, SNAG_STATUS_CONFIG } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils/currency";
import { formatRelativeTime } from "@/lib/utils";
import { RoomFormDialog } from "@/components/rooms/room-form-dialog";
import {
  ListTodo,
  FileText,
  AlertTriangle,
  IndianRupee,
  Pencil,
  ArrowLeft,
} from "lucide-react";
import { notFound } from "next/navigation";

function RoomDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-1/3" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-6 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function RoomDetailContent({
  projectId,
  roomId,
}: {
  projectId: string;
  roomId: string;
}) {
  let room;
  try {
    room = await getRoom(roomId);
  } catch {
    notFound();
  }

  const [tasks, documents, snags, expenses] = await Promise.all([
    getTasks(projectId, { room_id: roomId }),
    getDocuments(projectId, { room_id: roomId }),
    getSnags(projectId, { room_id: roomId }),
    getExpenses(projectId, { room_id: roomId }),
  ]);

  const typeConfig = ROOM_TYPE_CONFIG[room.room_type as keyof typeof ROOM_TYPE_CONFIG];
  const totalExpenses = expenses?.reduce((sum, e) => sum + (e.amount ?? 0), 0) ?? 0;
  const openTasks = tasks?.filter((t) => t.status !== "done").length ?? 0;
  const openSnags = snags?.filter((s) => s.status !== "resolved").length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
              <Link href={`/projects/${projectId}/rooms`}>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <h1 className="text-2xl font-bold tracking-tight">{room.name}</h1>
            <Badge variant="outline" className="capitalize">
              {typeConfig?.label ?? room.room_type?.replace("_", " ")}
            </Badge>
          </div>
          {room.description && (
            <p className="text-muted-foreground ml-10">{room.description}</p>
          )}
        </div>
        <RoomFormDialog projectId={projectId} room={room}>
          <Button variant="outline" size="sm">
            <Pencil className="h-3 w-3 mr-1" />
            Edit
          </Button>
        </RoomFormDialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tasks
            </CardTitle>
            <ListTodo className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openTasks}</div>
            <p className="text-xs text-muted-foreground">open of {tasks?.length ?? 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Documents
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{documents?.length ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Snags
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openSnags}</div>
            <p className="text-xs text-muted-foreground">open of {snags?.length ?? 0}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Expenses
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(totalExpenses)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent items for this room */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Tasks</CardTitle>
            <Link
              href={`/projects/${projectId}/tasks`}
              className="text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {!tasks || tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tasks yet.</p>
            ) : (
              tasks.slice(0, 5).map((task) => {
                const statusInfo = TASK_STATUS_CONFIG[task.status as keyof typeof TASK_STATUS_CONFIG];
                return (
                  <div
                    key={task.id}
                    className="flex items-center justify-between py-1.5 text-sm"
                  >
                    <span className="line-clamp-1">{task.title}</span>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {statusInfo?.label ?? task.status}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Snags */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Snags</CardTitle>
            <Link
              href={`/projects/${projectId}/snags`}
              className="text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {!snags || snags.length === 0 ? (
              <p className="text-sm text-muted-foreground">No snags yet.</p>
            ) : (
              snags.slice(0, 5).map((snag) => {
                const sConfig = SNAG_STATUS_CONFIG[snag.status as keyof typeof SNAG_STATUS_CONFIG];
                return (
                  <div
                    key={snag.id}
                    className="flex items-center justify-between py-1.5 text-sm"
                  >
                    <span className="line-clamp-1">{snag.title}</span>
                    <Badge
                      variant="outline"
                      className="shrink-0 text-xs"
                      style={{ color: sConfig?.color }}
                    >
                      {sConfig?.label ?? snag.status}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; roomId: string }>;
}) {
  const { projectId, roomId } = await params;

  return (
    <Suspense fallback={<RoomDetailSkeleton />}>
      <RoomDetailContent projectId={projectId} roomId={roomId} />
    </Suspense>
  );
}
