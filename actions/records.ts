"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { expenseSchema, inventorySchema, projectSchema, taskSchema, teamMemberSchema } from "@/lib/validations/schemas";

const entitySchema = z.enum(["projects", "tasks", "inventory_items", "expenses", "team_members"]);
type Entity = z.infer<typeof entitySchema>;
type Result<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

function validate(entity: Entity, values: Record<string, unknown>) {
  switch (entity) {
    case "projects": return projectSchema.safeParse(values);
    case "tasks": return taskSchema.safeParse(values);
    case "inventory_items": return inventorySchema.safeParse(values);
    case "expenses": return expenseSchema.safeParse(values);
    case "team_members": return teamMemberSchema.safeParse(values);
  }
}

async function getWorkspaceContext() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Your session has expired. Sign in and try again.");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("organization_id,role").eq("id", user.id).single();
  if (profileError || !profile) throw new Error("Your user is not connected to a workspace.");
  return { supabase, user, profile };
}

async function addActivity(supabase: Awaited<ReturnType<typeof createClient>>, orgId: string, actorId: string, action: string, entity: string, target: string) {
  await supabase.from("activity_logs").insert({ organization_id: orgId, actor_id: actorId, action, entity_type: entity, details: { target } });
}

export async function saveRecord(input: { entity: Entity; id?: string; values: Record<string, unknown> }): Promise<Result> {
  const requestedEntity = entitySchema.safeParse(input.entity);
  if (!requestedEntity.success) return { ok: false, error: "Unsupported record type." };
  const parsed = validate(requestedEntity.data, input.values);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || "Check the form and try again." };
  try {
    const { supabase, user, profile } = await getWorkspaceContext();
    const entity = requestedEntity.data;
    const rolesByEntity: Record<Entity, string[]> = { projects: ["admin", "project_manager"], tasks: ["admin", "project_manager", "site_supervisor"], inventory_items: ["admin", "project_manager", "site_supervisor"], expenses: ["admin", "project_manager", "accountant"], team_members: ["admin"] };
    if (!rolesByEntity[entity].includes(profile.role)) return { ok: false, error: `Your workspace role cannot manage ${entity.replaceAll("_", " ")}.` };
    const values = parsed.data as Record<string, unknown>;
    const { available_quantity: initialQuantity = 0, ...databaseValues } = values;
    const payload = { ...databaseValues, organization_id: profile.organization_id };
    let result;
    if (input.id) result = await supabase.from(entity).update(payload).eq("id", input.id).eq("organization_id", profile.organization_id).select().single();
    else result = await supabase.from(entity).insert({ ...payload, ...(entity === "expenses" ? { created_by: user.id } : {}), ...(entity === "tasks" ? { created_by: user.id } : {}) }).select().single();
    if (result.error) return { ok: false, error: result.error.message };
    if (entity === "inventory_items" && !input.id) {
      if (Number(initialQuantity) > 0) {
        const { error } = await supabase.rpc("adjust_inventory_stock", { p_item_id: result.data.id, p_quantity: Number(initialQuantity), p_type: "purchase", p_note: "Initial stock" });
        if (error) { await supabase.from(entity).delete().eq("id", result.data.id); return { ok: false, error: error.message }; }
      }
    }
    const label = String((values as Record<string, unknown>).name || (values as Record<string, unknown>).title || (values as Record<string, unknown>).full_name || "record");
    await addActivity(supabase, profile.organization_id, user.id, input.id ? "updated" : "created", entity, label);
    revalidatePath("/");
    revalidatePath(`/${entity === "inventory_items" ? "inventory" : entity}`);
    return { ok: true, data: result.data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong." };
  }
}

export async function deleteRecord(entityInput: string, id: string): Promise<Result> {
  const entity = entitySchema.safeParse(entityInput);
  const recordId = z.uuid().safeParse(id);
  if (!entity.success || !recordId.success) return { ok: false, error: "Invalid record." };
  try {
    const { supabase, user, profile } = await getWorkspaceContext();
    if (profile.role !== "admin") return { ok: false, error: "Only workspace admins can delete records." };
    const { error } = await supabase.from(entity.data).delete().eq("id", id).eq("organization_id", profile.organization_id);
    if (error) return { ok: false, error: error.message };
    await addActivity(supabase, profile.organization_id, user.id, "deleted", entity.data, id);
    revalidatePath("/");
    revalidatePath(`/${entity.data === "inventory_items" ? "inventory" : entity.data}`);
    return { ok: true, data: id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong." };
  }
}

export async function adjustInventory(input: { id: string; quantity: number; transaction_type: "purchase" | "adjustment" | "usage"; note: string }): Promise<Result> {
  const parsed = z.object({ id: z.uuid(), quantity: z.number().finite().refine((value) => value !== 0, "Quantity must not be zero."), transaction_type: z.enum(["purchase", "adjustment", "usage"]), note: z.string().max(500) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message || "Invalid stock adjustment." };
  try {
    const { supabase, user, profile } = await getWorkspaceContext();
    if (!["admin", "project_manager", "site_supervisor"].includes(profile.role)) return { ok: false, error: "Your workspace role cannot adjust inventory stock." };
    const { data, error } = await supabase.rpc("adjust_inventory_stock", { p_item_id: parsed.data.id, p_quantity: parsed.data.quantity, p_type: parsed.data.transaction_type, p_note: parsed.data.note });
    if (error) return { ok: false, error: error.message };
    await addActivity(supabase, profile.organization_id, user.id, "adjusted stock", "inventory_items", parsed.data.note || parsed.data.transaction_type);
    revalidatePath("/inventory");
    revalidatePath("/");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Stock could not be adjusted." };
  }
}
