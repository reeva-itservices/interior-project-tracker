import { Suspense } from "react";
import { getSnags } from "@/lib/actions/snags";
import { getRooms } from "@/lib/actions/rooms";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { SNAG_STATUS_CONFIG, TASK_PRIORITY_CONFIG } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { AlertTriangle, Plus, Camera } from "lucide-react";
import { SnagFormDialog } from "@/components/snags/snag-form-dialog";
import { SnagStatusToggle } from "@/components/snags/snag-status-toggle";

export const metadata = {
  title: "Snags | Interior Project Tracker",
};

function SnagsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="pt-4">
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

async function SnagsList({ projectId }: { projectId: string }) {
  const snags = await getSnags(projectId);

  if (!snags || snags.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="rounded-full bg-muted p-6 mb-4">
          <AlertTriangle className="h-10 w-10 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold">No snags yet</h3>
        <p className="text-muted-foreground mt-1 max-w-sm">
          Report issues and defects that need attention.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {snags.map((snag) => {
        const statusConfig = SNAG_STATUS_CONFIG[snag.status as keyof typeof SNAG_STATUS_CONFIG];
        const priorityConfig = TASK_PRIORITY_CONFIG[snag.priority as keyof typeof TASK_PRIORITY_CONFIG];
        const photoCount = (snag.photo_urls as string[])?.length ?? 0;

        return (
          <Card key={snag.id} className="hover:border-primary/20 transition-colors">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <SnagStatusToggle
                  snagId={snag.id}
                  currentStatus={snag.status}
                  projectId={projectId}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={`font-medium text-sm ${
                          snag.status === "resolved"
                            ? "line-through text-muted-foreground"
                            : ""
                        }`}
                      >
                        {snag.title}
                      </p>
                      {snag.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {snag.description}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant="outline"
                      className="shrink-0 text-xs"
                      style={{ color: statusConfig?.color }}
                    >
                      {statusConfig?.label ?? snag.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <Badge
                      variant="outline"
                      className="text-[10px] px-1.5 py-0"
                      style={{ color: priorityConfig?.color }}
                    >
                      {priorityConfig?.label ?? snag.priority}
                    </Badge>
                    {snag.rooms && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {(snag.rooms as { name: string }).name}
                      </Badge>
                    )}
                    {snag.assigned_to && (
                      <span className="text-[10px] text-muted-foreground">
                        → {snag.assigned_to}
                      </span>
                    )}
                    {photoCount > 0 && (
                      <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                        <Camera className="h-3 w-3" />
                        {photoCount}
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(snag.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default async function SnagsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const rooms = await getRooms(projectId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Snag List</h1>
          <p className="text-muted-foreground">
            Track defects and issues that need fixing.
          </p>
        </div>
        <SnagFormDialog projectId={projectId} rooms={rooms ?? []}>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Report Snag
          </Button>
        </SnagFormDialog>
      </div>

      <Suspense fallback={<SnagsSkeleton />}>
        <SnagsList projectId={projectId} />
      </Suspense>
    </div>
  );
}
