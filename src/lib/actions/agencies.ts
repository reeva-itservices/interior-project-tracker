"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// ─── Schemas ─────────────────────────────────────────────────

const createAgencySchema = z.object({
  project_id: z.string().uuid(),
  name: z.string().min(1, "Agency name is required").max(300),
  contact_person: z.string().max(200).optional(),
  phone: z.string().max(20).optional(),
  email: z.string().email().optional().or(z.literal("")),
  specialty: z.string().max(200).optional(),
  notes: z.string().max(2000).optional(),
});

const updateAgencySchema = createAgencySchema.partial().extend({
  id: z.string().uuid(),
});

const createContractSchema = z.object({
  agency_id: z.string().uuid(),
  project_id: z.string().uuid(),
  title: z.string().min(1).max(300),
  total_amount: z.number().nonnegative(),
  paid_amount: z.number().nonnegative().default(0),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  notes: z.string().max(2000).optional(),
});

const updateContractSchema = createContractSchema.partial().extend({
  id: z.string().uuid(),
});

// ─── Agency Queries ──────────────────────────────────────────

export async function getAgencies(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agencies")
    .select("*, contracts(count), expenses(amount)")
    .eq("project_id", projectId)
    .order("name");

  if (error) throw new Error(error.message);
  return data;
}

export async function getAgency(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agencies")
    .select("*, contracts(*), expenses(id, description, amount, date, payment_status)")
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ─── Contract Queries ────────────────────────────────────────

export async function getContracts(agencyId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .select("*")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
}

// ─── Agency Mutations ────────────────────────────────────────

export async function createAgency(formData: FormData) {
  const supabase = await createClient();

  const parsed = createAgencySchema.safeParse({
    project_id: formData.get("project_id"),
    name: formData.get("name"),
    contact_person: formData.get("contact_person") || undefined,
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    specialty: formData.get("specialty") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data, error } = await supabase
    .from("agencies")
    .insert(parsed.data)
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/agencies`);
  return { data };
}

export async function updateAgency(formData: FormData) {
  const supabase = await createClient();

  const parsed = updateAgencySchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name") || undefined,
    contact_person: formData.get("contact_person") || undefined,
    phone: formData.get("phone") || undefined,
    email: formData.get("email") || undefined,
    specialty: formData.get("specialty") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { id, ...updates } = parsed.data;

  const { data: agency } = await supabase
    .from("agencies")
    .select("project_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("agencies")
    .update(updates)
    .eq("id", id);

  if (error) return { error: { _form: [error.message] } };

  if (agency) revalidatePath(`/projects/${agency.project_id}/agencies`);
  return { success: true };
}

export async function deleteAgency(id: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("agencies").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/agencies`);
  return { success: true };
}

// ─── Contract Mutations ──────────────────────────────────────

export async function createContract(formData: FormData) {
  const supabase = await createClient();

  const parsed = createContractSchema.safeParse({
    agency_id: formData.get("agency_id"),
    project_id: formData.get("project_id"),
    title: formData.get("title"),
    total_amount: Number(formData.get("total_amount") || 0),
    paid_amount: Number(formData.get("paid_amount") || 0),
    start_date: formData.get("start_date") || undefined,
    end_date: formData.get("end_date") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data, error } = await supabase
    .from("contracts")
    .insert(parsed.data)
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/agencies`);
  return { data };
}

export async function updateContract(formData: FormData) {
  const supabase = await createClient();

  const parsed = updateContractSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title") || undefined,
    total_amount: formData.get("total_amount")
      ? Number(formData.get("total_amount"))
      : undefined,
    paid_amount: formData.get("paid_amount")
      ? Number(formData.get("paid_amount"))
      : undefined,
    start_date: formData.get("start_date") || undefined,
    end_date: formData.get("end_date") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { id, ...updates } = parsed.data;

  const { data: contract } = await supabase
    .from("contracts")
    .select("project_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("contracts")
    .update(updates)
    .eq("id", id);

  if (error) return { error: { _form: [error.message] } };

  if (contract) revalidatePath(`/projects/${contract.project_id}/agencies`);
  return { success: true };
}

export async function deleteContract(id: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("contracts").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/agencies`);
  return { success: true };
}
