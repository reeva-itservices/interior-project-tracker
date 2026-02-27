import { createClient } from "@/lib/supabase/server";

const BUCKET_NAME = "project-files";

/**
 * Build the storage path for a file.
 * Structure: /{projectId}/{roomId || 'general'}/{docType}/{filename}
 */
export function buildStoragePath(
  projectId: string,
  roomId: string | null,
  docType: string,
  filename: string,
): string {
  const sanitized = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const timestamped = `${Date.now()}_${sanitized}`;
  return `${projectId}/${roomId ?? "general"}/${docType}/${timestamped}`;
}

/**
 * Upload a file to Supabase Storage.
 */
export async function uploadFile(
  file: File,
  path: string,
): Promise<{ path: string; error: string | null }> {
  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    return { path: "", error: error.message };
  }

  return { path: data.path, error: null };
}

/**
 * Get a signed URL for a private file (60-minute expiry).
 */
export async function getSignedUrl(
  path: string,
  expiresIn = 3600,
): Promise<string | null> {
  const supabase = await createClient();

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(path, expiresIn);

  if (error) return null;
  return data.signedUrl;
}

/**
 * Delete a file from Supabase Storage.
 */
export async function deleteFile(path: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.storage.from(BUCKET_NAME).remove([path]);
  return !error;
}

/**
 * Get the public URL for a file (only works if bucket is public).
 */
export async function getPublicUrl(path: string): Promise<string> {
  const supabase = await createClient();
  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(path);
  return data.publicUrl;
}
