"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createCategory, createExpense } from "@/lib/actions/budget";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PAYMENT_STATUS_CONFIG, DEFAULT_WORK_CATEGORIES } from "@/lib/constants";
import { toast } from "sonner";
import { Plus, Loader2, FolderPlus, Receipt } from "lucide-react";

interface BudgetActionsProps {
  projectId: string;
  categories: { id: string; name: string; color?: string | null }[];
  rooms: { id: string; name: string }[];
  agencies: { id: string; name: string }[];
}

export function BudgetActions({
  projectId,
  categories,
  rooms,
  agencies,
}: BudgetActionsProps) {
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);

  return (
    <div className="flex items-center gap-2">
      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <Dialog open={expenseOpen} onOpenChange={setExpenseOpen}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DialogTrigger asChild onClick={() => setCategoryOpen(true)}>
                <DropdownMenuItem>
                  <FolderPlus className="h-4 w-4 mr-2" />
                  Budget Category
                </DropdownMenuItem>
              </DialogTrigger>
              <DialogTrigger asChild onClick={() => setExpenseOpen(true)}>
                <DropdownMenuItem>
                  <Receipt className="h-4 w-4 mr-2" />
                  Expense
                </DropdownMenuItem>
              </DialogTrigger>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Expense Dialog */}
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Expense</DialogTitle>
            </DialogHeader>
            <ExpenseForm
              projectId={projectId}
              categories={categories}
              rooms={rooms}
              agencies={agencies}
              onSuccess={() => setExpenseOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Category Dialog */}
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Budget Category</DialogTitle>
          </DialogHeader>
          <CategoryForm
            projectId={projectId}
            onSuccess={() => setCategoryOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Category Form ───────────────────────────────────────────

function CategoryForm({
  projectId,
  onSuccess,
}: {
  projectId: string;
  onSuccess: () => void;
}) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    formData.set("project_id", projectId);

    const result = await createCategory(formData);

    if (result.error) {
      toast.error("Failed to create category");
      setIsPending(false);
      return;
    }

    toast.success("Category added!");
    setIsPending(false);
    onSuccess();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="cat-name">
          Name <span className="text-destructive">*</span>
        </Label>
        <Input
          id="cat-name"
          name="name"
          placeholder="e.g. Electrical Work"
          required
        />
        <div className="flex flex-wrap gap-1.5 mt-1">
          {DEFAULT_WORK_CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              type="button"
              className="px-2 py-0.5 text-xs rounded-full border hover:bg-muted transition-colors"
              onClick={(e) => {
                const form = e.currentTarget.closest("form");
                if (form) {
                  const nameInput = form.querySelector(
                    'input[name="name"]'
                  ) as HTMLInputElement;
                  const colorInput = form.querySelector(
                    'input[name="color"]'
                  ) as HTMLInputElement;
                  if (nameInput) nameInput.value = cat.name;
                  if (colorInput) colorInput.value = cat.color;
                }
              }}
            >
              <span
                className="inline-block w-2 h-2 rounded-full mr-1"
                style={{ backgroundColor: cat.color }}
              />
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="cat-budget">Estimated Budget (₹)</Label>
        <Input
          id="cat-budget"
          name="estimated_budget"
          type="number"
          min="0"
          step="100"
          placeholder="0"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cat-color">Color</Label>
        <Input
          id="cat-color"
          name="color"
          type="color"
          defaultValue="#7C9A82"
          className="h-10 w-20"
        />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Add Category
        </Button>
      </div>
    </form>
  );
}

// ─── Expense Form ────────────────────────────────────────────

function ExpenseForm({
  projectId,
  categories,
  rooms,
  agencies,
  onSuccess,
}: {
  projectId: string;
  categories: { id: string; name: string; color?: string | null }[];
  rooms: { id: string; name: string }[];
  agencies: { id: string; name: string }[];
  onSuccess: () => void;
}) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    formData.set("project_id", projectId);

    const result = await createExpense(formData);

    if (result.error) {
      toast.error("Failed to add expense");
      setIsPending(false);
      return;
    }

    toast.success("Expense added!");
    setIsPending(false);
    onSuccess();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="exp-desc">
          Description <span className="text-destructive">*</span>
        </Label>
        <Input
          id="exp-desc"
          name="description"
          placeholder="What was this expense for?"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="exp-amount">
            Amount (₹) <span className="text-destructive">*</span>
          </Label>
          <Input
            id="exp-amount"
            name="amount"
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exp-date">
            Date <span className="text-destructive">*</span>
          </Label>
          <Input
            id="exp-date"
            name="date"
            type="date"
            required
            defaultValue={new Date().toISOString().split("T")[0]}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Category</Label>
          <Select name="category_id">
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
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

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Agency</Label>
          <Select name="agency_id">
            <SelectTrigger>
              <SelectValue placeholder="Select agency" />
            </SelectTrigger>
            <SelectContent>
              {agencies.map((ag) => (
                <SelectItem key={ag.id} value={ag.id}>
                  {ag.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Payment Status</Label>
          <Select name="payment_status" defaultValue="pending">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(PAYMENT_STATUS_CONFIG).map(([val, config]) => (
                <SelectItem key={val} value={val}>
                  {config.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="exp-notes">Notes</Label>
        <Textarea
          id="exp-notes"
          name="notes"
          placeholder="Additional notes..."
          rows={2}
        />
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Add Expense
        </Button>
      </div>
    </form>
  );
}
