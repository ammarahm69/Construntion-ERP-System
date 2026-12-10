"use client";

import { useEffect } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { expenseSchema, inventorySchema, projectSchema, taskSchema, teamMemberSchema } from "@/lib/validations/schemas";
import { useWorkspace } from "@/components/workspace-provider";
import type { Expense, InventoryItem, Project, Task, TeamMember } from "@/types/workspace";

export type RecordKind = "projects" | "tasks" | "inventory_items" | "expenses" | "team_members";
type FormValues = Record<string, string | number | undefined>;
type RecordType = Project | Task | InventoryItem | Expense | TeamMember;

const schemas = { projects: projectSchema, tasks: taskSchema, inventory_items: inventorySchema, expenses: expenseSchema, team_members: teamMemberSchema };
const titles: Record<RecordKind, string> = { projects: "project", tasks: "task", inventory_items: "material", expenses: "expense", team_members: "team member" };

type Field = { name: string; label: string; type?: "text" | "email" | "number" | "date" | "textarea" | "select"; required?: boolean; wide?: boolean; disabled?: boolean; min?: number; step?: number; options?: { value: string; label: string }[]; placeholder?: string };

export function RecordDialog({ kind, item, onClose, defaults = {} }: { kind: RecordKind; item?: RecordType; onClose: () => void; defaults?: Record<string, unknown> }) {
  const { data, demo, save } = useWorkspace();
  const values = (item || {}) as Partial<Record<string, unknown>>;
  const nextCode = `BF-${new Date().getFullYear()}-${String(data.projects.reduce((highest, project) => Math.max(highest, Number(project.code.split("-").at(-1)) || 0), 0) + 1).padStart(3, "0")}`;
  const currentMemberId = data.team_members.find((member) => member.user_id === data.currentUser.id)?.id || "";
  const createDefaults = kind === "projects" && !item ? { code: nextCode, project_manager_id: currentMemberId } : kind === "tasks" && !item ? { status: "todo", priority: "medium", assigned_to: currentMemberId } : kind === "expenses" && !item ? { category: "materials", payment_status: "pending", expense_date: new Date().toISOString().slice(0, 10) } : kind === "team_members" && !item ? { role: "site_supervisor" } : {};
  const base = { ...createDefaults, ...defaults, ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value == null ? "" : typeof value === "number" ? value : String(value)])) } as unknown as FormValues;
  const fields = fieldsFor(kind, data, Boolean(item));
  const form = useForm<FormValues>({ resolver: demo ? undefined : zodResolver(schemas[kind]) as unknown as Resolver<FormValues>, defaultValues: base, mode: "onBlur" });
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = form;

  useEffect(() => { reset(base); }, [item, kind]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(formValues: FormValues) {
    const input = { ...formValues };
    if (kind === "projects" && !item) input.code ||= `BF-${new Date().getFullYear()}-${String(data.projects.length + 1).padStart(3, "0")}`;
    if (await save(kind, input, item?.id)) onClose();
  }

  return <div className="form-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="record-form" role="dialog" aria-modal="true" aria-labelledby="recordDialogTitle"><button className="form-close" onClick={onClose} aria-label="Close"><X size={17}/></button><h2 id="recordDialogTitle">{item ? "Edit" : "Add"} {titles[kind]}</h2><p>Enter the details for this workspace record.</p><form onSubmit={handleSubmit(submit)}><div className="record-form-grid">{fields.map((field) => <label className={field.wide ? "wide" : ""} key={field.name}>{field.label}{field.type === "select" ? <select {...register(field.name)} required={field.required} disabled={field.disabled} defaultValue={String(base[field.name] ?? "")}><option value="">Select {field.label.toLowerCase()}</option>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.type === "textarea" ? <textarea {...register(field.name)} placeholder={field.placeholder} disabled={field.disabled}/> : <input {...register(field.name, field.type === "number" ? { valueAsNumber: true } : {})} type={field.type || "text"} min={field.min} step={field.step} required={field.required} placeholder={field.placeholder} disabled={field.disabled}/>}{errors[field.name] && <small className="field-error">{String(errors[field.name]?.message || "Please check this field.")}</small>}</label>)}</div><div className="record-form-footer"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={isSubmitting}>{isSubmitting ? "Saving…" : item ? "Save changes" : `Add ${titles[kind]}`}</button></div></form></section></div>;
}

function fieldsFor(kind: RecordKind, data: ReturnType<typeof useWorkspace>["data"], isEditing: boolean): Field[] {
  const projectOptions = data.projects.map((project) => ({ value: project.id, label: `${project.name} · ${project.code}` }));
  const memberOptions = data.team_members.map((member) => ({ value: member.id, label: `${member.full_name}${member.user_id === data.currentUser.id ? " (you)" : ""}` }));
  if (kind === "projects") return [
    { name: "name", label: "Project name", required: true, placeholder: "e.g. Gulberg Heights" }, { name: "code", label: "Project code", required: true, placeholder: `BF-${new Date().getFullYear()}-001` },
    { name: "location", label: "Location", placeholder: "City and site" }, { name: "client_name", label: "Client name", placeholder: "Client or developer" },
    { name: "start_date", label: "Start date", type: "date" }, { name: "expected_completion_date", label: "Expected completion", type: "date" },
    { name: "total_budget", label: "Total budget (PKR)", type: "number", min: 0, step: 1000, required: true }, { name: "project_manager_id", label: "Project manager", type: "select", options: memberOptions },
    { name: "status", label: "Status", type: "select", required: true, options: ["planning", "active", "on_hold", "completed"].map((value) => ({ value, label: value.replace("_", " ").replace(/^./, (s) => s.toUpperCase()) })) },
    { name: "description", label: "Description", type: "textarea", wide: true },
  ];
  if (kind === "tasks") return [
    { name: "title", label: "Task name", required: true, wide: true, placeholder: "What needs to get done?" },
    { name: "project_id", label: "Project", type: "select", required: true, options: projectOptions }, { name: "assigned_to", label: "Assigned to", type: "select", options: memberOptions },
    { name: "status", label: "Status", type: "select", required: true, options: ["todo", "in_progress", "review", "completed"].map((value) => ({ value, label: value.replace("_", " ").replace(/^./, (s) => s.toUpperCase()) })) },
    { name: "priority", label: "Priority", type: "select", required: true, options: ["low", "medium", "high", "urgent"].map((value) => ({ value, label: value.replace(/^./, (s) => s.toUpperCase()) })) },
    { name: "due_date", label: "Due date", type: "date" }, { name: "description", label: "Description", type: "textarea", wide: true },
  ];
  if (kind === "inventory_items") return [
    { name: "name", label: "Material name", required: true }, { name: "sku", label: "SKU", required: true },
    { name: "category", label: "Category", required: true, placeholder: "Materials, masonry…" }, { name: "unit", label: "Unit", required: true, placeholder: "bag, ton, cft…" },
    { name: "available_quantity", label: isEditing ? "Available quantity (managed by stock adjustment)" : "Opening stock", type: "number", min: 0, step: 0.001, required: true, disabled: isEditing },
    { name: "minimum_stock", label: "Minimum stock alert", type: "number", min: 0, step: 0.001, required: true },
    { name: "unit_cost", label: "Unit cost (PKR)", type: "number", min: 0, step: 1, required: true }, { name: "supplier", label: "Supplier" },
  ];
  if (kind === "expenses") return [
    { name: "title", label: "Expense title", required: true, wide: true }, { name: "project_id", label: "Project", type: "select", options: projectOptions },
    { name: "category", label: "Category", type: "select", required: true, options: ["materials", "labour", "equipment", "transportation", "utilities", "other"].map((value) => ({ value, label: value.replace(/^./, (s) => s.toUpperCase()) })) },
    { name: "amount", label: "Amount (PKR)", type: "number", min: 0.01, step: 1, required: true }, { name: "expense_date", label: "Date", type: "date", required: true }, { name: "vendor", label: "Vendor" },
    { name: "payment_status", label: "Payment status", type: "select", required: true, options: ["paid", "pending", "overdue"].map((value) => ({ value, label: value.replace(/^./, (s) => s.toUpperCase()) })) },
    { name: "description", label: "Description", type: "textarea", wide: true },
  ];
  return [
    { name: "full_name", label: "Full name", required: true }, { name: "email", label: "Email", type: "email", required: true },
    { name: "phone", label: "Phone" }, { name: "job_title", label: "Job title" }, { name: "department", label: "Department" },
    { name: "role", label: "Role", type: "select", required: true, options: ["admin", "project_manager", "accountant", "site_supervisor"].map((value) => ({ value, label: value.replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase()) })) },
  ];
}
