import { validatePublicLink } from "@/lib/actions/sharing";
import { notFound } from "next/navigation";
import { getRoom } from "@/lib/actions/rooms";
import { getTasks } from "@/lib/actions/tasks";
import { getDocuments } from "@/lib/actions/documents";
import { getSnags } from "@/lib/actions/snags";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ROOM_TYPE_LABELS,
  TASK_STATUS_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_PRIORITY_COLORS,
  SNAG_STATUS_LABELS,
} from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  CheckSquare,
  FileText,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ token: string; roomId: string }>;
}

export default async function SharedRoomPage({ params }: Props) {
  const { token, roomId } = await params;
  const linkData = await validatePublicLink(token);

  if (!linkData) {
    notFound();
  }

  const projectId = ((linkData as any).projects as any).id;
  const room = await getRoom(roomId);

  if (!room) {
    notFound();
  }

  const [tasks, documents, snags] =
    await Promise.all([
      getTasks(projectId, { room_id: roomId }),
      getDocuments(projectId, { room_id: roomId }),
      getSnags(projectId, { room_id: roomId }),
    ]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <Link
            href={`/shared/${token}`}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-3"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to project
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{room.name}</h1>
            <Badge variant="outline">
              {ROOM_TYPE_LABELS[
                room.room_type as keyof typeof ROOM_TYPE_LABELS
              ] || room.room_type}
            </Badge>
          </div>
          {room.description && (
            <p className="mt-2 text-sm text-muted-foreground">
              {room.description}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-8">
        {/* Tasks */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <CheckSquare className="h-5 w-5" />
            Tasks ({tasks?.length || 0})
          </h2>
          {tasks && tasks.length > 0 ? (
            <div className="space-y-2">
              {tasks.map((task: any) => (
                <Card key={task.id}>
                  <CardContent className="py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {task.title}
                      </p>
                      {task.due_date && (
                        <p className="text-xs text-muted-foreground">
                          Due {formatDate(task.due_date)}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline">
                      {TASK_STATUS_LABELS[
                        task.status as keyof typeof TASK_STATUS_LABELS
                      ] || task.status}
                    </Badge>
                    <Badge
                      className={
                        TASK_PRIORITY_COLORS[
                          task.priority as keyof typeof TASK_PRIORITY_COLORS
                        ] || ""
                      }
                    >
                      {TASK_PRIORITY_LABELS[
                        task.priority as keyof typeof TASK_PRIORITY_LABELS
                      ] || task.priority}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No tasks yet.</p>
          )}
        </section>

        {/* Documents */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Documents ({documents?.length || 0})
          </h2>
          {documents && documents.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {documents.map((doc: any) => (
                <Card key={doc.id}>
                  <CardContent className="py-3">
                    <p className="font-medium text-sm truncate">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {doc.file_type} · {formatDate(doc.created_at)}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No documents yet.</p>
          )}
        </section>

        {/* Snags */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Snags ({snags?.length || 0})
          </h2>
          {snags && snags.length > 0 ? (
            <div className="space-y-2">
              {snags.map((snag: any) => (
                <Card key={snag.id}>
                  <CardContent className="py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {snag.title}
                      </p>
                      {snag.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {snag.description}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline">
                      {SNAG_STATUS_LABELS[
                        snag.status as keyof typeof SNAG_STATUS_LABELS
                      ] || snag.status}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No snags reported.</p>
          )}
        </section>

        <footer className="text-center text-xs text-muted-foreground py-8 border-t">
          Shared via Interior Project Tracker
        </footer>
      </main>
    </div>
  );
}
