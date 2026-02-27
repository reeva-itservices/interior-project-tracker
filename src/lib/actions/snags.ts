"use server";

import { createClient } from "@/lib/supabase/server";
import { uploadFile } from "@/lib/supabase/storage";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// ─── Schemas ─────────────────────────────────────────────────

const createSnagSchema = z.object({
  project_id: z.string().uuid(),
  room_id: z.string().uuid().nullable().optional(),
  title: z.string().min(1, "Title is required").max(300),
  description: z.string().max(2000).optional(),
  status: z.enum(["open", "in_progress", "resolved"]).default("open"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  assigned_to: z.string().max(200).optional(),
});

const updateSnagSchema = createSnagSchema.partial().extend({
  id: z.string().uuid(),
});

// ─── Queries ─────────────────────────────────────────────────

export async function getSnags(projectId: string, filters?: {
  room_id?: string;
  status?: string;
}) {
  const supabase = await createClient();
  let query = supabase
    .from("snag_items")
    .select("*, rooms:room_id(name)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (filters?.room_id) query = query.eq("room_id", filters.room_id);
  if (filters?.status) query = query.eq("status", filters.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

// ─── Mutations ───────────────────────────────────────────────

export async function createSnag(formData: FormData) {
  const supabase = await createClient();

  const parsed = createSnagSchema.safeParse({
    project_id: formData.get("project_id"),
    room_id: formData.get("room_id") || null,
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    status: formData.get("status") || "open",
    priority: formData.get("priority") || "medium",
    assigned_to: formData.get("assigned_to") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  // Handle photo uploads
  const photos = formData.getAll("photos") as File[];
  const photoUrls: string[] = [];

  for (const photo of photos) {
    if (photo && photo.size > 0) {
      const storagePath = `${parsed.data.project_id}/snags/${Date.now()}_${photo.name}`;
      const result = await uploadFile(photo, storagePath);
      if (result) {
        photoUrls.push(storagePath);
      }
    }
  }

  const { data, error } = await supabase
    .from("snag_items")
    .insert({
      ...parsed.data,
      photo_urls: photoUrls.length > 0 ? photoUrls : null,
    })
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/snags`);
  return { data };
}

export async function updateSnag(formData: FormData) {
  const supabase = await createClient();

  const parsed = updateSnagSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title") || undefined,
    description: formData.get("description") || undefined,
    status: formData.get("status") || undefined,
    priority: formData.get("priority") || undefined,
    room_id: formData.get("room_id") || undefined,
    assigned_to: formData.get("assigned_to") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { id, ...updates } = parsed.data;

  const { data: snag } = await supabase
    .from("snag_items")
    .select("project_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("snag_items")
    .update(updates)
    .eq("id", id);

  if (error) return { error: { _form: [error.message] } };

  if (snag) revalidatePath(`/projects/${snag.project_id}/snags`);
  return { success: true };
}

export async function updateSnagStatus(
  id: string,
  status: "open" | "in_progress" | "resolved",
  projectId: string
) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("snag_items")
    .update({ status })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/snags`);
  return { success: true };
}

export async function addSnagPhoto(
  id: string,
  formData: FormData,
  projectId: string
) {
  const supabase = await createClient();

  const file = formData.get("photo") as File | null;
  if (!file) return { error: "No photo provided" };

  const storagePath = `${projectId}/snags/${Date.now()}_${file.name}`;
  const result = await uploadFile(file, storagePath);
  if (!result) return { error: "Failed to upload photo" };

  // Get existing photos
  const { data: snag } = await supabase
    .from("snag_items")
    .select("photo_urls")
    .eq("id", id)
    .single();

  const existingPhotos = (snag?.photo_urls as string[]) || [];

  const { error } = await supabase
    .from("snag_items")
    .update({ photo_urls: [...existingPhotos, storagePath] })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/snags`);
  return { success: true };
}
