export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";
export type TaskStatus = "todo" | "in_progress" | "review" | "completed";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type ExpenseCategory = "materials" | "labour" | "equipment" | "transportation" | "utilities" | "other";
export type PaymentStatus = "paid" | "pending" | "overdue";
export type Role = "admin" | "project_manager" | "accountant" | "site_supervisor";

export type Project = { id: string; organization_id: string; name: string; code: string; description: string; location: string; client_name: string; start_date: string; expected_completion_date: string; total_budget: number; project_manager_id: string | null; status: ProjectStatus; created_at: string; updated_at: string };
export type Task = { id: string; organization_id: string; project_id: string; title: string; description: string; status: TaskStatus; priority: TaskPriority; assigned_to: string | null; due_date: string; created_at: string };
export type InventoryItem = { id: string; organization_id: string; name: string; sku: string; category: string; unit: string; available_quantity: number; minimum_stock: number; unit_cost: number; supplier: string; updated_at: string };
export type Expense = { id: string; organization_id: string; project_id: string | null; title: string; category: ExpenseCategory; amount: number; expense_date: string; vendor: string; payment_status: PaymentStatus; description: string; created_at: string };
export type TeamMember = { id: string; organization_id: string; full_name: string; email: string; phone: string; job_title: string; department: string; role: Role; user_id: string | null };
export type Activity = { id: string; actor: string; action: string; target: string; created_at: string };
export type WorkspaceData = { organization: { id: string; name: string; is_demo_workspace: boolean }; currentUser: { id: string; full_name: string; email: string; role: Role }; projects: Project[]; tasks: Task[]; inventory_items: InventoryItem[]; expenses: Expense[]; team_members: TeamMember[]; activities: Activity[] };
