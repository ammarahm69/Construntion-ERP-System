"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adjustInventory as adjustInventoryAction, deleteRecord as deleteRecordAction, saveRecord as saveRecordAction } from "@/actions/records";
import { updateWorkspaceNameAction } from "@/actions/auth";
import type { WorkspaceData } from "@/types/workspace";

type Entity = "projects" | "tasks" | "inventory_items" | "expenses" | "team_members";
type ContextValue = { data: WorkspaceData; demo: boolean; save: (entity: Entity, values: Record<string, unknown>, id?: string) => Promise<boolean>; remove: (entity: Entity, id: string, confirmed?: boolean) => Promise<boolean>; adjustStock: (id: string, quantity: number, type: "purchase" | "adjustment" | "usage", note: string) => Promise<boolean>; renameWorkspace: (name: string) => Promise<boolean> };
const Context = createContext<ContextValue | null>(null);
const storageKey = "buildflow-demo-workspace-v1";

export function WorkspaceProvider({ children, initialData, demo }: { children: ReactNode; initialData: WorkspaceData; demo: boolean }) {
  const [data, setData] = useState(initialData);
  const router = useRouter();

  useEffect(() => {
    if (!demo) return;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setData(JSON.parse(saved) as WorkspaceData);
    } catch { localStorage.removeItem(storageKey); }
  }, [demo]);

  useEffect(() => {
    if (!demo) setData(initialData);
  }, [demo, initialData]);

  useEffect(() => {
    if (demo) localStorage.setItem(storageKey, JSON.stringify(data));
  }, [data, demo]);

  async function save(entity: Entity, values: Record<string, unknown>, id?: string) {
    if (!demo) {
      const result = await saveRecordAction({ entity, id, values });
      if (!result.ok) { toast.error(result.error); return false; }
      toast.success(id ? "Changes saved" : "Record created");
      router.refresh();
      return true;
    }
    const entityKey = entity as keyof Pick<WorkspaceData, Entity>;
    const collection = data[entityKey] as unknown as Record<string, unknown>[];
    const savedId = id || crypto.randomUUID();
    const record = { ...values, id: savedId, organization_id: data.organization.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    const nextCollection = id ? collection.map((item) => item.id === id ? { ...item, ...record } : item) : [record, ...collection];
    const label = String(values.name || values.title || values.full_name || "record");
    const activity = { id: crypto.randomUUID(), actor: data.currentUser.full_name, action: id ? "updated" : "created", target: label, created_at: new Date().toISOString() };
    const nextData = { ...data, [entityKey]: nextCollection, activities: [activity, ...data.activities].slice(0, 12) } as WorkspaceData;
    localStorage.setItem(storageKey, JSON.stringify(nextData));
    setData(nextData);
    toast.success(id ? "Changes saved" : "Record created");
    return true;
  }

  async function remove(entity: Entity, id: string, confirmed = false) {
    if (!confirmed && !window.confirm("Delete this record? This cannot be undone.")) return false;
    if (!demo) {
      const result = await deleteRecordAction(entity, id);
      if (!result.ok) { toast.error(result.error); return false; }
      toast.success("Record deleted");
      router.refresh();
      return true;
    }
    const entityKey = entity as keyof Pick<WorkspaceData, Entity>;
    const collection = data[entityKey] as unknown as Record<string, unknown>[];
    const record = collection.find((item) => item.id === id);
    const label = String(record?.name || record?.title || record?.full_name || "record");
    const activity = { id: crypto.randomUUID(), actor: data.currentUser.full_name, action: "deleted", target: label, created_at: new Date().toISOString() };
    let nextData = { ...data, [entityKey]: collection.filter((item) => item.id !== id), activities: [activity, ...data.activities].slice(0, 12) } as WorkspaceData;
    if (entity === "projects") nextData = { ...nextData, tasks: nextData.tasks.filter((task) => task.project_id !== id), expenses: nextData.expenses.map((expense) => expense.project_id === id ? { ...expense, project_id: null } : expense) };
    localStorage.setItem(storageKey, JSON.stringify(nextData));
    setData(nextData);
    toast.success("Record deleted");
    return true;
  }

  async function adjustStock(id: string, quantity: number, type: "purchase" | "adjustment" | "usage", note: string) {
    if (!demo) {
      const result = await adjustInventoryAction({ id, quantity, transaction_type: type, note });
      if (!result.ok) { toast.error(result.error); return false; }
      toast.success("Stock updated");
      router.refresh();
      return true;
    }
    const item = data.inventory_items.find((entry) => entry.id === id);
    if (!item || item.available_quantity + quantity < 0 || quantity === 0) { toast.error("Stock cannot become negative or remain unchanged."); return false; }
    const activity = { id: crypto.randomUUID(), actor: data.currentUser.full_name, action: quantity > 0 ? "received stock for" : "issued stock for", target: item?.name || "material", created_at: new Date().toISOString() };
    const nextData = { ...data, inventory_items: data.inventory_items.map((entry) => entry.id === id ? { ...entry, available_quantity: entry.available_quantity + quantity, updated_at: new Date().toISOString() } : entry), activities: [activity, ...data.activities].slice(0, 12) };
    localStorage.setItem(storageKey, JSON.stringify(nextData));
    setData(nextData);
    toast.success("Stock updated");
    return true;
  }

  async function renameWorkspace(name: string) {
    if (!demo) {
      const result = await updateWorkspaceNameAction(name);
      if (result.error) { toast.error(result.error); return false; }
      toast.success(result.success || "Workspace updated");
      router.refresh();
      return true;
    }
    const nextData = { ...data, organization: { ...data.organization, name } };
    localStorage.setItem(storageKey, JSON.stringify(nextData));
    setData(nextData);
    toast.success("Workspace name updated");
    return true;
  }

  return <Context.Provider value={{ data, demo, save, remove, adjustStock, renameWorkspace }}>{children}</Context.Provider>;
}

export function useWorkspace() {
  const context = useContext(Context);
  if (!context) throw new Error("useWorkspace must be rendered inside WorkspaceProvider.");
  return context;
}
