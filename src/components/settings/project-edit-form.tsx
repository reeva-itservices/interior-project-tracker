"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateProject } from "@/lib/actions/projects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { PROJECT_STATUS_LABELS } from "@/lib/constants";

interface Project {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  status: string;
}

export function ProjectEditForm({ project }: { project: Project }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    formData.set("id", project.id);
    const result = await updateProject(formData);

    if (result.error) {
      const errors = result.error;
      const msg =
        typeof errors === "object" && "_form" in errors
          ? (errors as { _form: string[] })._form[0]
          : "Failed to update project";
      toast.error(msg);
    } else {
      toast.success("Project updated!");
      router.refresh();
    }
    setIsPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="project-name">Project Name</Label>
        <Input
          id="project-name"
          name="name"
          defaultValue={project.name}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="project-description">Description</Label>
        <Textarea
          id="project-description"
          name="description"
          defaultValue={project.description || ""}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="project-address">Address</Label>
        <Input
          id="project-address"
          name="address"
          defaultValue={project.address || ""}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="project-status">Status</Label>
        <Select name="status" defaultValue={project.status}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
        Save Changes
      </Button>
    </form>
  );
}
