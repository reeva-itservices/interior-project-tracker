import { Suspense } from "react";
import { getNotifications, markAllNotificationsRead } from "@/lib/actions/sharing";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeTime } from "@/lib/utils";
import { Bell, CheckCheck } from "lucide-react";
import { MarkAllReadButton } from "@/components/notifications/mark-all-read-button";

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">
            Stay updated on project activity and shares.
          </p>
        </div>
        <MarkAllReadButton />
      </div>

      <Suspense fallback={<NotificationsSkeleton />}>
        <NotificationsList />
      </Suspense>
    </div>
  );
}

async function NotificationsList() {
  const notifications = await getNotifications();

  if (!notifications || notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Bell className="h-12 w-12 text-muted-foreground/30 mb-4" />
        <p className="text-lg font-medium text-muted-foreground">
          All caught up!
        </p>
        <p className="text-sm text-muted-foreground">
          You have no notifications yet.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {notifications.map((notif: any) => (
        <li
          key={notif.id}
          className={`flex items-start gap-3 rounded-lg border p-4 transition-colors ${
            notif.is_read
              ? "bg-background"
              : "bg-accent/30 border-accent-foreground/10"
          }`}
        >
          <div
            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
              notif.is_read ? "bg-transparent" : "bg-primary"
            }`}
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm">{notif.message}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {formatRelativeTime(notif.created_at)}
            </p>
          </div>
          {!notif.is_read && (
            <Badge variant="outline" className="shrink-0 text-xs">
              New
            </Badge>
          )}
        </li>
      ))}
    </ul>
  );
}

function NotificationsSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-start gap-3 rounded-lg border p-4">
          <Skeleton className="h-2 w-2 rounded-full mt-1.5" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}
