"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAgency, updateAgency } from "@/lib/actions/agencies";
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
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface AgencyFormDialogProps {
  projectId: string;
  agency?: {
    id: string;
    name: string;
    contact_person?: string | null;
    phone?: string | null;
    email?: string | null;
    specialty?: string | null;
    notes?: string | null;
  };
  children: React.ReactNode;
}

export function AgencyFormDialog({
  projectId,
  agency,
  children,
}: AgencyFormDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const isEditing = !!agency;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    formData.set("project_id", projectId);

    if (isEditing) {
      formData.set("id", agency.id);
    }

    const result = isEditing
      ? await updateAgency(formData)
      : await createAgency(formData);

    if (result.error) {
      toast.error("Failed to save agency");
      setIsPending(false);
      return;
    }

    toast.success(isEditing ? "Agency updated!" : "Agency added!");
    setOpen(false);
    setIsPending(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Agency" : "Add Agency"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ag-name">
              Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="ag-name"
              name="name"
              defaultValue={agency?.name}
              placeholder="e.g. Sharma Electricals"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ag-contact">Contact Person</Label>
            <Input
              id="ag-contact"
              name="contact_person"
              defaultValue={agency?.contact_person ?? ""}
              placeholder="Full name"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ag-phone">Phone</Label>
              <Input
                id="ag-phone"
                name="phone"
                type="tel"
                defaultValue={agency?.phone ?? ""}
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ag-email">Email</Label>
              <Input
                id="ag-email"
                name="email"
                type="email"
                defaultValue={agency?.email ?? ""}
                placeholder="email@example.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ag-specialty">Specialty</Label>
            <Input
              id="ag-specialty"
              name="specialty"
              defaultValue={agency?.specialty ?? ""}
              placeholder="e.g. Plumbing, Carpentry, Electrical"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ag-notes">Notes</Label>
            <Textarea
              id="ag-notes"
              name="notes"
              defaultValue={agency?.notes ?? ""}
              placeholder="Additional notes..."
              rows={3}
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
              {isEditing ? "Save" : "Add Agency"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
