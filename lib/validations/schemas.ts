import { z } from "zod";

const optionalDate = z.union([z.literal(""), z.iso.date()]).transform((value) => value || null);
const optionalUuid = z.union([z.literal(""), z.uuid()]).transform((value) => value || null);

export const projectSchema = z.object({ name: z.string().trim().min(2).max(140), code: z.string().trim().min(2).max(32), description: z.string().trim().max(3000).default(""), location: z.string().trim().max(240).default(""), client_name: z.string().trim().max(160).default(""), start_date: optionalDate, expected_completion_date: optionalDate, total_budget: z.coerce.number().min(0), project_manager_id: optionalUuid, status: z.enum(["planning", "active", "on_hold", "completed"]) });
export const taskSchema = z.object({ project_id: z.uuid(), title: z.string().trim().min(2).max(180), description: z.string().trim().max(3000).default(""), status: z.enum(["todo", "in_progress", "review", "completed"]), priority: z.enum(["low", "medium", "high", "urgent"]), assigned_to: optionalUuid, due_date: optionalDate });
export const inventorySchema = z.object({ name: z.string().trim().min(2).max(140), sku: z.string().trim().min(2).max(48), category: z.string().trim().min(2).max(80), unit: z.string().trim().min(1).max(32), available_quantity: z.coerce.number().min(0).default(0), minimum_stock: z.coerce.number().min(0), unit_cost: z.coerce.number().min(0), supplier: z.string().trim().max(180).default("") });
export const expenseSchema = z.object({ project_id: optionalUuid, title: z.string().trim().min(2).max(180), category: z.enum(["materials", "labour", "equipment", "transportation", "utilities", "other"]), amount: z.coerce.number().positive(), expense_date: z.iso.date(), vendor: z.string().trim().max(180).default(""), payment_status: z.enum(["paid", "pending", "overdue"]), description: z.string().trim().max(3000).default("") });
export const teamMemberSchema = z.object({ full_name: z.string().trim().min(2).max(140), email: z.email().trim().max(180), phone: z.string().trim().max(40).default(""), job_title: z.string().trim().max(120).default(""), department: z.string().trim().max(120).default(""), role: z.enum(["admin", "project_manager", "accountant", "site_supervisor"]) });

export const signInSchema = z.object({ email: z.email().trim(), password: z.string().min(8).max(128) });
export const registrationSchema = signInSchema.extend({ full_name: z.string().trim().min(2).max(140) });
export const organizationSchema = z.object({ name: z.string().trim().min(2).max(120), seed_demo: z.boolean().default(true) });
