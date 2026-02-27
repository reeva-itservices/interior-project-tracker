"use client";

import { useRouter } from "next/navigation";
import { markAllNotificationsRead } from "@/lib/actions/sharing";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CheckCheck } from "lucide-react";

export function MarkAllReadButton() {
  const router = useRouter();

  async function handleMarkAll() {
    const result = await markAllNotificationsRead();
    if (result.error) {
      toast.error("Failed to mark notifications as read");
      return;
    }
    toast.success("All notifications marked as read");
    router.refresh();
  }

  return (
    <Button variant="outline" size="sm" onClick={handleMarkAll}>
      <CheckCheck className="h-4 w-4 mr-2" />
      Mark all read
    </Button>
  );
}
