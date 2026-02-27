import { Suspense } from "react";
import Link from "next/link";
import { getRooms } from "@/lib/actions/rooms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ROOM_TYPE_CONFIG } from "@/lib/constants";
import { Plus, DoorOpen, FileText, AlertTriangle, ListTodo } from "lucide-react";
import { RoomFormDialog } from "@/components/rooms/room-form-dialog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  return { title: "Rooms | Interior Project Tracker" };
}

function RoomsListSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-5 w-3/4" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-1/2" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

async function RoomsList({ projectId }: { projectId: string }) {
  const rooms = await getRooms(projectId);

  if (!rooms || rooms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-muted p-6 mb-4">
          <DoorOpen className="h-10 w-10 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">No rooms yet</h3>
        <p className="text-muted-foreground mt-1 max-w-sm">
          Add rooms to organize your project by area.
        </p>
        <RoomFormDialog projectId={projectId}>
          <Button className="mt-6">
            <Plus className="h-4 w-4 mr-2" />
            Add Room
          </Button>
        </RoomFormDialog>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => {
        const typeConfig = ROOM_TYPE_CONFIG[room.room_type as keyof typeof ROOM_TYPE_CONFIG];
        const taskCount = (room.tasks as { count: number }[])?.[0]?.count ?? 0;
        const docCount = (room.documents as { count: number }[])?.[0]?.count ?? 0;
        const snagCount = (room.snag_items as { count: number }[])?.[0]?.count ?? 0;

        return (
          <Link
            key={room.id}
            href={`/projects/${projectId}/rooms/${room.id}`}
          >
            <Card className="transition-colors hover:border-primary/30 hover:bg-muted/30 cursor-pointer h-full">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{room.name}</CardTitle>
                  <Badge variant="outline" className="shrink-0 text-xs capitalize">
                    {typeConfig?.label ?? room.room_type?.replace("_", " ")}
                  </Badge>
                </div>
                {room.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    {room.description}
                  </p>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <ListTodo className="h-3 w-3" />
                    {taskCount} tasks
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    {docCount} docs
                  </span>
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    {snagCount} snags
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

export default async function RoomsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Rooms</h1>
          <p className="text-muted-foreground">
            Organize your project by rooms and areas.
          </p>
        </div>
        <RoomFormDialog projectId={projectId}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Room
          </Button>
        </RoomFormDialog>
      </div>

      <Suspense fallback={<RoomsListSkeleton />}>
        <RoomsList projectId={projectId} />
      </Suspense>
    </div>
  );
}
