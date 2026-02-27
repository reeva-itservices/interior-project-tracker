"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// ─── Schemas ─────────────────────────────────────────────────

const createCategorySchema = z.object({
  project_id: z.string().uuid(),
  name: z.string().min(1).max(200),
  estimated_budget: z.number().nonnegative().default(0),
  color: z.string().max(50).optional(),
});

const updateCategorySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200).optional(),
  estimated_budget: z.number().nonnegative().optional(),
  color: z.string().max(50).optional(),
});

const createExpenseSchema = z.object({
  project_id: z.string().uuid(),
  room_id: z.string().uuid().nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  agency_id: z.string().uuid().nullable().optional(),
  contract_id: z.string().uuid().nullable().optional(),
  description: z.string().min(1, "Description is required").max(500),
  amount: z.number().positive("Amount must be positive"),
  date: z.string().min(1, "Date is required"),
  payment_status: z.enum(["pending", "partial", "paid"]).default("pending"),
  receipt_url: z.string().url().nullable().optional(),
  notes: z.string().max(1000).optional(),
});

const updateExpenseSchema = createExpenseSchema.partial().extend({
  id: z.string().uuid(),
});

// ─── Category Queries ────────────────────────────────────────

export async function getCategories(projectId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("work_categories")
    .select("*, expenses(amount)")
    .eq("project_id", projectId)
    .order("name");

  if (error) throw new Error(error.message);
  return data;
}

// ─── Expense Queries ─────────────────────────────────────────

export async function getExpenses(projectId: string, filters?: {
  room_id?: string;
  category_id?: string;
  agency_id?: string;
  payment_status?: string;
}) {
  const supabase = await createClient();
  let query = supabase
    .from("expenses")
    .select("*, work_categories:category_id(name, color), agencies:agency_id(name), rooms:room_id(name)")
    .eq("project_id", projectId)
    .order("date", { ascending: false });

  if (filters?.room_id) query = query.eq("room_id", filters.room_id);
  if (filters?.category_id) query = query.eq("category_id", filters.category_id);
  if (filters?.agency_id) query = query.eq("agency_id", filters.agency_id);
  if (filters?.payment_status) query = query.eq("payment_status", filters.payment_status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function getBudgetSummary(projectId: string) {
  const supabase = await createClient();

  const [categoriesRes, expensesRes] = await Promise.all([
    supabase
      .from("work_categories")
      .select("id, name, color, estimated_budget")
      .eq("project_id", projectId),
    supabase
      .from("expenses")
      .select("amount, category_id, payment_status")
      .eq("project_id", projectId),
  ]);

  if (categoriesRes.error) throw new Error(categoriesRes.error.message);
  if (expensesRes.error) throw new Error(expensesRes.error.message);

  const categories = categoriesRes.data ?? [];
  const expenses = expensesRes.data ?? [];

  const totalBudget = categories.reduce(
    (sum, c) => sum + (c.estimated_budget ?? 0),
    0
  );

  const totalSpent = expenses.reduce((sum, e) => sum + (e.amount ?? 0), 0);

  const totalPending = expenses
    .filter((e) => e.payment_status !== "paid")
    .reduce((sum, e) => sum + (e.amount ?? 0), 0);

  const categoryBreakdown = categories.map((cat) => {
    const catExpenses = expenses.filter((e) => e.category_id === cat.id);
    const spent = catExpenses.reduce((s, e) => s + (e.amount ?? 0), 0);
    return {
      ...cat,
      spent,
      remaining: (cat.estimated_budget ?? 0) - spent,
      percentage:
        cat.estimated_budget && cat.estimated_budget > 0
          ? Math.round((spent / cat.estimated_budget) * 100)
          : 0,
    };
  });

  return {
    totalBudget,
    totalSpent,
    totalRemaining: totalBudget - totalSpent,
    totalPending,
    categoryBreakdown,
  };
}

// ─── Category Mutations ──────────────────────────────────────

export async function createCategory(formData: FormData) {
  const supabase = await createClient();

  const parsed = createCategorySchema.safeParse({
    project_id: formData.get("project_id"),
    name: formData.get("name"),
    estimated_budget: Number(formData.get("estimated_budget") || 0),
    color: formData.get("color") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data, error } = await supabase
    .from("work_categories")
    .insert(parsed.data)
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/budget`);
  return { data };
}

export async function updateCategory(formData: FormData) {
  const supabase = await createClient();

  const parsed = updateCategorySchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name") || undefined,
    estimated_budget: formData.get("estimated_budget")
      ? Number(formData.get("estimated_budget"))
      : undefined,
    color: formData.get("color") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { id, ...updates } = parsed.data;

  const { data: cat } = await supabase
    .from("work_categories")
    .select("project_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("work_categories")
    .update(updates)
    .eq("id", id);

  if (error) return { error: { _form: [error.message] } };

  if (cat) revalidatePath(`/projects/${cat.project_id}/budget`);
  return { success: true };
}

export async function deleteCategory(id: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("work_categories")
    .delete()
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/budget`);
  return { success: true };
}

// ─── Expense Mutations ───────────────────────────────────────

export async function createExpense(formData: FormData) {
  const supabase = await createClient();

  const parsed = createExpenseSchema.safeParse({
    project_id: formData.get("project_id"),
    room_id: formData.get("room_id") || null,
    category_id: formData.get("category_id") || null,
    agency_id: formData.get("agency_id") || null,
    contract_id: formData.get("contract_id") || null,
    description: formData.get("description"),
    amount: Number(formData.get("amount")),
    date: formData.get("date"),
    payment_status: formData.get("payment_status") || "pending",
    receipt_url: formData.get("receipt_url") || null,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert(parsed.data)
    .select()
    .single();

  if (error) return { error: { _form: [error.message] } };

  revalidatePath(`/projects/${parsed.data.project_id}/budget`);
  return { data };
}

export async function updateExpense(formData: FormData) {
  const supabase = await createClient();

  const parsed = updateExpenseSchema.safeParse({
    id: formData.get("id"),
    description: formData.get("description") || undefined,
    amount: formData.get("amount") ? Number(formData.get("amount")) : undefined,
    date: formData.get("date") || undefined,
    payment_status: formData.get("payment_status") || undefined,
    room_id: formData.get("room_id") || undefined,
    category_id: formData.get("category_id") || undefined,
    agency_id: formData.get("agency_id") || undefined,
    contract_id: formData.get("contract_id") || undefined,
    receipt_url: formData.get("receipt_url") || undefined,
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const { id, ...updates } = parsed.data;

  const { data: exp } = await supabase
    .from("expenses")
    .select("project_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("expenses")
    .update(updates)
    .eq("id", id);

  if (error) return { error: { _form: [error.message] } };

  if (exp) revalidatePath(`/projects/${exp.project_id}/budget`);
  return { success: true };
}

export async function deleteExpense(id: string, projectId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}/budget`);
  return { success: true };
}
