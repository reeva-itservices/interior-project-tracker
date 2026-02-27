"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRoom, updateRoom } from "@/lib/actions/rooms";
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
import { ROOM_TYPE_CONFIG } from "@/lib/constants";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface RoomFormDialogProps {
  projectId: string;
  room?: {
    id: string;
    name: string;
    room_type: string;
    description?: string | null;
  };
  children: React.ReactNode;
}

export function RoomFormDialog({
  projectId,
  room,
  children,
}: RoomFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const isEditing = !!room;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    formData.set("project_id", projectId);

    if (isEditing) {
      formData.set("id", room.id);
    }

    const result = isEditing
      ? await updateRoom(formData)
      : await createRoom(formData);

    if (result.error) {
      const msg =
        typeof result.error === "object" && "_form" in result.error
          ? (result.error as { _form: string[] })._form[0]
          : "Something went wrong.";
      toast.error(msg);
      setIsPending(false);
      return;
    }

    toast.success(isEditing ? "Room updated!" : "Room added!");
    setOpen(false);
    setIsPending(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Room" : "Add Room"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="room-name">
              Room Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="room-name"
              name="name"
              defaultValue={room?.name}
              placeholder="e.g. Master Bedroom"
              required
              maxLength={200}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="room-type">
              Room Type <span className="text-destructive">*</span>
            </Label>
            <Select name="room_type" defaultValue={room?.room_type || ""} required>
              <SelectTrigger>
                <SelectValue placeholder="Select room type" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ROOM_TYPE_CONFIG).map(([value, config]) => (
                  <SelectItem key={value} value={value}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="room-description">Description</Label>
            <Textarea
              id="room-description"
              name="description"
              defaultValue={room?.description ?? ""}
              placeholder="Notes about this room..."
              rows={3}
              maxLength={1000}
            />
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
              {isEditing ? "Save" : "Add Room"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
