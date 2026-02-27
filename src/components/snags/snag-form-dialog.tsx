"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSnag } from "@/lib/actions/snags";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TASK_PRIORITY_CONFIG } from "@/lib/constants";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface SnagFormDialogProps {
  projectId: string;
  rooms: { id: string; name: string }[];
  children: React.ReactNode;
}

export function SnagFormDialog({
  projectId,
  rooms,
  children,
}: SnagFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    formData.set("project_id", projectId);

    const result = await createSnag(formData);

    if (result.error) {
      toast.error("Failed to report snag");
      setIsPending(false);
      return;
    }

    toast.success("Snag reported!");
    setOpen(false);
    setIsPending(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report Snag</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="snag-title">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="snag-title"
              name="title"
              placeholder="What's the issue?"
              required
              maxLength={300}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="snag-desc">Description</Label>
            <Textarea
              id="snag-desc"
              name="description"
              placeholder="Describe the issue in detail..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select name="priority" defaultValue="medium">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TASK_PRIORITY_CONFIG).map(([val, config]) => (
                    <SelectItem key={val} value={val}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Room</Label>
              <Select name="room_id">
                <SelectTrigger>
                  <SelectValue placeholder="Select room" />
                </SelectTrigger>
                <SelectContent>
                  {rooms.map((room) => (
                    <SelectItem key={room.id} value={room.id}>
                      {room.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="snag-assigned">Assigned To</Label>
            <Input
              id="snag-assigned"
              name="assigned_to"
              placeholder="Who should fix this?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="snag-photos">Photos</Label>
            <Input
              id="snag-photos"
              name="photos"
              type="file"
              accept="image/*"
              multiple
            />
            <p className="text-xs text-muted-foreground">
              Attach photos of the defect
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Report Snag
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
