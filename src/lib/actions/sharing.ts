"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import crypto from "crypto";

// ─── Schemas ─────────────────────────────────────────────────

const shareProjectSchema = z.object({
  project_id: z.string().uuid(),
  shared_with_email: z.string().email("Valid email required"),
  role: z.enum(["viewer", "editor"]).default("viewer"),
});

const shareRoomSchema = z.object({
  room_id: z.string().uuid(),
  shared_with_email: z.string().email("Valid email required"),
  role: z.enum(["viewer", "editor"]).default("viewer"),
});

const createPublicLinkSchema = z.object({
  project_id: z.string().uuid(),
  room_id: z.string().uuid().nullable().optional(),
  expires_at: z.string().optional(),
});

// ─── Queries ─────────────────────────────────────────────────

export async function getProjectShares(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_shares")
    .select("*, profiles:shared_with(full_name, email, avatar_url)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

export async function getRoomShares(roomId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("room_shares")
    .select("*, profiles:shared_with(full_name, email, avatar_url)")
    .eq("room_id", roomId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

export async function getPublicLinks(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("public_links")
    .select("*")
    .eq("project_id", projectId)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

export async function getActivityLog(projectId: string, limit = 50) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activity_log")
    .select("*, profiles:user_id(full_name, avatar_url)")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data;
}

export async function getNotifications() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw new Error(error.message);
  return data;
}

export async function getUnreadNotificationCount() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;

  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (error) return 0;
  return count ?? 0;
}

// ─── Mutations ───────────────────────────────────────────────

export async function shareProject(formData: FormData) {
  const supabase = await createClient();
  const admin = createAdminClient();

  const parsed = shareProjectSchema.safeParse({
    project_id: formData.get("project_id"),
    shared_with_email: formData.get("shared_with_email"),
    role: formData.get("role") || "viewer",
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  // Look up user by email using admin client
  const { data: users } = await admin.auth.admin.listUsers();
  const targetUser = users?.users?.find(
    (u) => u.email === parsed.data.shared_with_email
  );

  if (!targetUser) {
    return {
      error: {
        shared_with_email: [
          "User not found. They need to sign up first.",
        ],
      },
    };
  }

  const { data, error } = await supabase
    .from("project_shares")
    .insert({
      project_id: parsed.data.project_id,
      shared_with: targetUser.id,
      role: parsed.data.role,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return { error: { _form: ["Project already shared with this user"] } };
    }
    return { error: { _form: [error.message] } };
  }

  // Create notification for the shared user
  await supabase.from("notifications").insert({
    user_id: targetUser.id,
    type: "project_shared",
    title: "Project shared with you",
    message: `You've been given ${parsed.data.role} access to a project.`,
    link: `/projects/${parsed.data.project_id}`,
  });

  revalidatePath(`/projects/${parsed.data.project_id}/settings`);
  return { data };
}

export async function shareRoom(formData: FormData) {
  const supabase = await createClient();
  const admin = createAdminClient();

  const parsed = shareRoomSchema.safeParse({
    room_id: formData.get("room_id"),
    shared_with_email: formData.get("shared_with_email"),
    role: formData.get("role") || "viewer",
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data: users } = await admin.auth.admin.listUsers();
  const targetUser = users?.users?.find(
    (u) => u.email === parsed.data.shared_with_email
  );

  if (!targetUser) {
    return {
      error: {
        shared_with_email: ["User not found. They need to sign up first."],
      },
    };
  }

  const { data, error } = await supabase
    .from("room_shares")
    .insert({
      room_id: parsed.data.room_id,
      shared_with: targetUser.id,
      role: parsed.data.role,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return { error: { _form: ["Room already shared with this user"] } };
    }
    return { error: { _form: [error.message] } };
  }

  return { data };
}

export async function revokeProjectShare(shareId: string, projectId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("project_shares")
    .delete()
    .eq("id", shareId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/settings`);
  return { success: true };
}

export async function revokeRoomShare(shareId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("room_shares")
    .delete()
    .eq("id", shareId);

  if (error) return { error: error.message };
  return { success: true };
}

export async function createPublicLink(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const parsed = createPublicLinkSchema.safeParse({
    project_id: formData.get("project_id"),
    room_id: formData.get("room_id") || null,
    expires_at: formData.get("expires_at") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const token = crypto.randomBytes(32).toString("hex");

  const { data, error } = await supabase
    .from("public_links")
    .insert({
      ...parsed.data,
      token,
      created_by: user.id,
      is_active: true,
    })
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/settings`);
  return { data };
}

export async function deactivatePublicLink(linkId: string, projectId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("public_links")
    .update({ is_active: false })
    .eq("id", linkId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/settings`);
  return { success: true };
}

export async function markNotificationRead(notificationId: string) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId);

  if (error) return { error: error.message };

  revalidatePath("/notifications");
  return { success: true };
}

export async function markAllNotificationsRead() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (error) return { error: error.message };

  revalidatePath("/notifications");
  return { success: true };
}

// ─── Public Link Validation (for shared views) ──────────────

export async function validatePublicLink(token: string) {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("public_links")
    .select("*, projects(id, name, description, address, status)")
    .eq("token", token)
    .eq("is_active", true)
    .single();

  if (error || !data) return null;

  // Check expiration
  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    return null;
  }

  return data;
}
