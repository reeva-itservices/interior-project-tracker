import { validatePublicLink } from "@/lib/actions/sharing";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getRooms } from "@/lib/actions/rooms";
import { getBudgetSummary } from "@/lib/actions/budget";
import { formatCurrency } from "@/lib/utils/currency";
import {
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_COLORS,
  ROOM_TYPE_LABELS,
} from "@/lib/constants";
import { Home, IndianRupee, Layers } from "lucide-react";
import Link from "next/link";

interface Props {
  params: Promise<{ token: string }>;
}

export default async function SharedProjectPage({ params }: Props) {
  const { token } = await params;
  const linkData = await validatePublicLink(token);

  if (!linkData) {
    notFound();
  }

  const project = (linkData as any).projects;
  const [rooms, summary] = await Promise.all([
    getRooms(project.id),
    getBudgetSummary(project.id),
  ]);

  const statusColor =
    PROJECT_STATUS_COLORS[project.status as keyof typeof PROJECT_STATUS_COLORS] ||
    "bg-gray-100 text-gray-800";
  const statusLabel =
    PROJECT_STATUS_LABELS[project.status as keyof typeof PROJECT_STATUS_LABELS] ||
    project.status;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto max-w-4xl px-4 py-6">
          <div className="flex items-center gap-3">
            <Home className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {project.name}
              </h1>
              {project.address && (
                <p className="text-sm text-muted-foreground">
                  {project.address}
                </p>
              )}
            </div>
            <Badge className={`ml-auto ${statusColor}`}>{statusLabel}</Badge>
          </div>
          {project.description && (
            <p className="mt-3 text-sm text-muted-foreground">
              {project.description}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-8">
        {/* Budget Overview */}
        {summary && (
          <section>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <IndianRupee className="h-5 w-5" />
              Budget Overview
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground">Total Budget</p>
                  <p className="text-xl font-bold">
                    {formatCurrency(summary.totalBudget)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground">Total Spent</p>
                  <p className="text-xl font-bold">
                    {formatCurrency(summary.totalSpent)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground">Remaining</p>
                  <p className="text-xl font-bold">
                    {formatCurrency(summary.totalBudget - summary.totalSpent)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-xl font-bold">
                    {formatCurrency(summary.totalPending)}
                  </p>
                </CardContent>
              </Card>
            </div>
          </section>
        )}

        {/* Rooms */}
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Layers className="h-5 w-5" />
            Rooms ({rooms?.length || 0})
          </h2>
          {rooms && rooms.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {rooms.map((room: any) => (
                <Link
                  key={room.id}
                  href={`/shared/${token}/room/${room.id}`}
                >
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">{room.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Badge variant="outline">
                        {ROOM_TYPE_LABELS[
                          room.room_type as keyof typeof ROOM_TYPE_LABELS
                        ] || room.room_type}
                      </Badge>
                      {room.description && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                          {room.description}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No rooms added to this project yet.
            </p>
          )}
        </section>

        <footer className="text-center text-xs text-muted-foreground py-8 border-t">
          Shared via Interior Project Tracker
        </footer>
      </main>
    </div>
  );
}
