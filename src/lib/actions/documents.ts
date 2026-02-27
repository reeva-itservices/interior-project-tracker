"use server";

import { createClient } from "@/lib/supabase/server";
import { uploadFile, deleteFile } from "@/lib/supabase/storage";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// ─── Schemas ─────────────────────────────────────────────────

const createDocumentSchema = z.object({
  project_id: z.string().uuid(),
  room_id: z.string().uuid().nullable().optional(),
  doc_type: z.string().min(1),
  title: z.string().min(1, "Title is required").max(300),
  notes: z.string().max(2000).optional(),
  version: z.number().int().default(1),
});

// ─── Queries ─────────────────────────────────────────────────

export async function getDocuments(projectId: string, filters?: {
  room_id?: string;
  doc_type?: string;
}) {
  const supabase = await createClient();
  let query = supabase
    .from("documents")
    .select("*, rooms:room_id(name)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (filters?.room_id) query = query.eq("room_id", filters.room_id);
  if (filters?.doc_type) query = query.eq("doc_type", filters.doc_type);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

// ─── Mutations ───────────────────────────────────────────────

export async function uploadDocument(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const file = formData.get("file") as File | null;
  if (!file) return { error: { _form: ["No file provided"] } };

  const parsed = createDocumentSchema.safeParse({
    project_id: formData.get("project_id"),
    room_id: formData.get("room_id") || null,
    doc_type: formData.get("doc_type"),
    title: formData.get("title") || file.name,
    notes: formData.get("notes") || undefined,
    version: formData.get("version") ? Number(formData.get("version")) : 1,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  // Upload to Supabase Storage
  const storagePath = `${parsed.data.project_id}/${Date.now()}_${file.name}`;
  const uploadResult = await uploadFile(file, storagePath);

  if (!uploadResult) {
    return { error: { _form: ["Failed to upload file"] } };
  }

  // Create document record
  const { data, error } = await supabase
    .from("documents")
    .insert({
      ...parsed.data,
      file_url: storagePath,
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      uploaded_by: user.id,
    })
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/documents`);
  return { data };
}

export async function deleteDocument(
  id: string,
  storagePath: string,
  projectId: string
) {
  const supabase = await createClient();

  // Delete from storage
  if (storagePath) {
    await deleteFile(storagePath);
  }

  const { error } = await supabase.from("documents").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/documents`);
  return { success: true };
}

export async function updateDocumentNotes(
  id: string,
  notes: string,
  projectId: string
) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("documents")
    .update({ notes })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/documents`);
  return { success: true };
}
