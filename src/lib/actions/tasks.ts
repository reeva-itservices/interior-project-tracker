"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// ─── Schemas ─────────────────────────────────────────────────

const createTaskSchema = z.object({
  project_id: z.string().uuid(),
  room_id: z.string().uuid().nullable().optional(),
  title: z.string().min(1, "Title is required").max(300),
  description: z.string().max(2000).optional(),
  status: z
    .enum(["backlog", "todo", "in_progress", "review", "done"])
    .default("todo"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  due_date: z.string().nullable().optional(),
  assigned_to: z.string().uuid().nullable().optional(),
  sort_order: z.number().int().default(0),
});

const updateTaskSchema = createTaskSchema.partial().extend({
  id: z.string().uuid(),
});

// ─── Queries ─────────────────────────────────────────────────

export async function getTasks(projectId: string, filters?: {
  status?: string;
  room_id?: string;
  priority?: string;
}) {
  const supabase = await createClient();
  let query = supabase
    .from("tasks")
    .select("*, rooms:room_id(name)")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (filters?.status) query = query.eq("status", filters.status);
  if (filters?.room_id) query = query.eq("room_id", filters.room_id);
  if (filters?.priority) query = query.eq("priority", filters.priority);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function getTasksByStatus(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("*, rooms:room_id(name)")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);

  // Group by status for Kanban columns
  const columns: Record<string, typeof data> = {
    backlog: [],
    todo: [],
    in_progress: [],
    review: [],
    done: [],
  };

  for (const task of data ?? []) {
    if (columns[task.status]) {
      columns[task.status].push(task);
    }
  }

  return columns;
}

// ─── Mutations ───────────────────────────────────────────────

export async function createTask(formData: FormData) {
  const supabase = await createClient();

  const parsed = createTaskSchema.safeParse({
    project_id: formData.get("project_id"),
    room_id: formData.get("room_id") || null,
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    status: formData.get("status") || "todo",
    priority: formData.get("priority") || "medium",
    due_date: formData.get("due_date") || null,
    assigned_to: formData.get("assigned_to") || null,
    sort_order: formData.get("sort_order")
      ? Number(formData.get("sort_order"))
      : 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert(parsed.data)
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/tasks`);
  return { data };
}

export async function updateTask(formData: FormData) {
  const supabase = await createClient();

  const parsed = updateTaskSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title") || undefined,
    description: formData.get("description") || undefined,
    status: formData.get("status") || undefined,
    priority: formData.get("priority") || undefined,
    room_id: formData.get("room_id") || undefined,
    due_date: formData.get("due_date") || undefined,
    assigned_to: formData.get("assigned_to") || undefined,
    sort_order: formData.get("sort_order")
      ? Number(formData.get("sort_order"))
      : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { id, ...updates } = parsed.data;

  const { data: task } = await supabase
    .from("tasks")
    .select("project_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("tasks")
    .update(updates)
    .eq("id", id);

  if (error) return { error: { _form: [error.message] } };

  if (task) revalidatePath(`/projects/${task.project_id}/tasks`);
  return { success: true };
}

export async function deleteTask(id: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/tasks`);
  return { success: true };
}

/** Update task status + sort_order from Kanban drag-and-drop */
export async function reorderTask(
  taskId: string,
  newStatus: string,
  newSortOrder: number,
  projectId: string
) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("tasks")
    .update({ status: newStatus, sort_order: newSortOrder })
    .eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/tasks`);
  return { success: true };
}
