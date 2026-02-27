"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { shareProject } from "@/lib/actions/sharing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";

export function ShareProjectForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    formData.set("project_id", projectId);

    const result = await shareProject(formData);

    if (result.error) {
      const errors = result.error;
      const msg =
        typeof errors === "object" && "shared_with_email" in errors
          ? (errors as { shared_with_email: string[] }).shared_with_email[0]
          : typeof errors === "object" && "_form" in errors
          ? (errors as { _form: string[] })._form[0]
          : "Failed to share project";
      toast.error(msg);
      setIsPending(false);
      return;
    }

    toast.success("Project shared!");
    setIsPending(false);
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-3">
      <div className="flex-1 space-y-2">
        <Label htmlFor="share-email">Email address</Label>
        <Input
          id="share-email"
          name="shared_with_email"
          type="email"
          placeholder="user@example.com"
          required
        />
      </div>
      <div className="space-y-2">
        <Label>Role</Label>
        <Select name="role" defaultValue="viewer">
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="viewer">Viewer</SelectItem>
            <SelectItem value="editor">Editor</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <UserPlus className="h-4 w-4" />
        )}
      </Button>
    </form>
  );
}
