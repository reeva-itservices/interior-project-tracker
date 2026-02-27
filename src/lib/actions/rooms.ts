"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// ─── Schemas ─────────────────────────────────────────────────

const createRoomSchema = z.object({
  project_id: z.string().uuid(),
  name: z.string().min(1, "Room name is required").max(200),
  room_type: z.string().min(1),
  description: z.string().max(1000).optional(),
  sort_order: z.number().int().optional(),
});

const updateRoomSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200).optional(),
  room_type: z.string().optional(),
  description: z.string().max(1000).optional(),
  sort_order: z.number().int().optional(),
});

// ─── Queries ─────────────────────────────────────────────────

export async function getRooms(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rooms")
    .select(
      `*, 
       tasks(count), 
       documents(count), 
       snag_items(count),
       expenses:expenses(amount)`
    )
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
}

export async function getRoom(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ─── Mutations ───────────────────────────────────────────────

export async function createRoom(formData: FormData) {
  const supabase = await createClient();

  const parsed = createRoomSchema.safeParse({
    project_id: formData.get("project_id"),
    name: formData.get("name"),
    room_type: formData.get("room_type"),
    description: formData.get("description"),
    sort_order: formData.get("sort_order")
      ? Number(formData.get("sort_order"))
      : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data, error } = await supabase
    .from("rooms")
    .insert(parsed.data)
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}`);
  revalidatePath(`/projects/${parsed.data.project_id}/rooms`);
  return { data };
}

export async function updateRoom(formData: FormData) {
  const supabase = await createClient();

  const parsed = updateRoomSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name") || undefined,
    room_type: formData.get("room_type") || undefined,
    description: formData.get("description") || undefined,
    sort_order: formData.get("sort_order")
      ? Number(formData.get("sort_order"))
      : undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { id, ...updates } = parsed.data;

  // Get project_id for revalidation
  const { data: room } = await supabase
    .from("rooms")
    .select("project_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("rooms")
    .update(updates)
    .eq("id", id);

  if (error) return { error: { _form: [error.message] } };

  if (room) {
    revalidatePath(`/projects/${room.project_id}/rooms`);
  }
  return { success: true };
}

export async function deleteRoom(id: string, projectId: string) {
  const supabase = await createClient();

  const { error } = await supabase.from("rooms").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/rooms`);
  return { success: true };
}

export async function reorderRooms(
  projectId: string,
  orderedIds: string[]
) {
  const supabase = await createClient();

  const updates = orderedIds.map((id, index) =>
    supabase.from("rooms").update({ sort_order: index }).eq("id", id)
  );

  await Promise.all(updates);
  revalidatePath(`/projects/${projectId}/rooms`);
  return { success: true };
}
