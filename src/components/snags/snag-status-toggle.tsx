"use client";

import { useRouter } from "next/navigation";
import { updateSnagStatus } from "@/lib/actions/snags";
import { toast } from "sonner";
import { Circle, Clock, CheckCircle2 } from "lucide-react";

interface SnagStatusToggleProps {
  snagId: string;
  currentStatus: string;
  projectId: string;
}

const STATUS_CYCLE = ["open", "in_progress", "resolved"] as const;

const STATUS_ICONS: Record<string, React.ReactNode> = {
  open: <Circle className="h-5 w-5 text-red-500" />,
  in_progress: <Clock className="h-5 w-5 text-yellow-500" />,
  resolved: <CheckCircle2 className="h-5 w-5 text-green-500" />,
};

export function SnagStatusToggle({
  snagId,
  currentStatus,
  projectId,
}: SnagStatusToggleProps) {
  const router = useRouter();

  async function handleToggle() {
    const currentIndex = STATUS_CYCLE.indexOf(
      currentStatus as (typeof STATUS_CYCLE)[number]
    );
    const nextStatus = STATUS_CYCLE[(currentIndex + 1) % STATUS_CYCLE.length];

    const result = await updateSnagStatus(snagId, nextStatus, projectId);
    if (result?.error) {
      toast.error("Failed to update status");
      return;
    }
    router.refresh();
  }

  return (
    <button
      onClick={handleToggle}
      className="shrink-0 mt-0.5 hover:scale-110 transition-transform"
      title={`Status: ${currentStatus}. Click to cycle.`}
    >
      {STATUS_ICONS[currentStatus] ?? STATUS_ICONS.open}
    </button>
  );
}
