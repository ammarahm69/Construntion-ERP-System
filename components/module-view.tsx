"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CalendarDays, CirclePlus, FilePenLine, LayoutGrid, List, Package, Plus, Search, Trash2, Users, Wallet } from "lucide-react";
import { format } from "date-fns";
import { useWorkspace } from "@/components/workspace-provider";
import { RecordDialog, type RecordKind } from "@/components/record-dialog";
import type { Expense, InventoryItem, Project, Task, TeamMember } from "@/types/workspace";

const currency = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
const categories = ["materials", "labour", "equipment", "transportation", "utilities", "other"];
const kinds: Record<string, RecordKind> = { projects: "projects", tasks: "tasks", inventory: "inventory_items", expenses: "expenses", team: "team_members" };
const config: Record<string, { title: string; description: string; singular: string; icon: typeof Package }> = {
  projects: { title: "Projects", description: "Plan work, track budgets and keep every site moving.", singular: "project", icon: Package },
  tasks: { title: "Tasks", description: "Coordinate site work, ownership, priorities and due dates.", singular: "task", icon: CalendarDays },
  inventory: { title: "Inventory", description: "Keep materials, suppliers and stock levels in view.", singular: "material", icon: Package },
  expenses: { title: "Expenses", description: "Track project spending and payment status in PKR.", singular: "expense", icon: Wallet },
  team: { title: "Team", description: "Find the people responsible for getting work done.", singular: "team member", icon: Users },
};

export function ModuleView({ module, initialQuery = "", openOnLoad = false }: { module: keyof typeof kinds; initialQuery?: string; openOnLoad?: boolean }) {
  const { data, save, remove, adjustStock } = useWorkspace();
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [sort, setSort] = useState("recent");
  const [view, setView] = useState<"table" | "kanban">("table");
  const [dialog, setDialog] = useState<{ item?: Project | Task | InventoryItem | Expense | TeamMember } | null>(null);
  const [adjustments, setAdjustments] = useState<Record<string, string>>({});
  const { title, description, singular, icon: Icon } = config[module];
  const kind = kinds[module];
  const isAdmin = data.currentUser.role === "admin";
  const canManage = module === "projects" ? ["admin", "project_manager"].includes(data.currentUser.role) : module === "tasks" || module === "inventory" ? ["admin", "project_manager", "site_supervisor"].includes(data.currentUser.role) : module === "expenses" ? ["admin", "project_manager", "accountant"].includes(data.currentUser.role) : isAdmin;

  useEffect(() => { if (openOnLoad) setDialog({}); }, [openOnLoad]);

  const projectNames = useMemo(() => new Map(data.projects.map((project) => [project.id, project.name])), [data.projects]);
  const rows = useMemo(() => {
    if (module === "projects") {
      let items = data.projects.filter((item) => `${item.name} ${item.code} ${item.location} ${item.client_name}`.toLowerCase().includes(query.toLowerCase()));
      if (filter !== "all") items = items.filter((item) => item.status === filter);
      if (sort === "budget") items = [...items].sort((a, b) => Number(b.total_budget) - Number(a.total_budget));
      else if (sort === "deadline") items = [...items].sort((a, b) => (a.expected_completion_date || "9999").localeCompare(b.expected_completion_date || "9999"));
      else items = [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));
      return items;
    }
    if (module === "tasks") {
      let items = data.tasks.filter((item) => `${item.title} ${item.description} ${projectNames.get(item.project_id) || ""}`.toLowerCase().includes(query.toLowerCase()));
      if (filter !== "all") items = items.filter((item) => item.status === filter);
      return items;
    }
    if (module === "inventory") return data.inventory_items.filter((item) => `${item.name} ${item.sku} ${item.category} ${item.supplier}`.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || (filter === "low" ? item.available_quantity <= item.minimum_stock : item.category.toLowerCase() === filter))).sort((a, b) => a.name.localeCompare(b.name));
    if (module === "expenses") return data.expenses.filter((item) => `${item.title} ${item.vendor} ${item.category} ${projectNames.get(item.project_id || "") || ""}`.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || item.category === filter) && (paymentFilter === "all" || item.payment_status === paymentFilter)).sort((a, b) => b.expense_date.localeCompare(a.expense_date));
    return data.team_members.filter((item) => `${item.full_name} ${item.email} ${item.job_title} ${item.department} ${item.role}`.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || item.role === filter)).sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [module, data, query, filter, paymentFilter, sort, projectNames]);

  function projectName(id: string | null) { return data.projects.find((project) => project.id === id)?.name || "Unassigned"; }
  const projectTotals = useMemo(() => new Map(data.projects.map((project) => [project.id, data.expenses.filter((expense) => expense.project_id === project.id).reduce((sum, expense) => sum + Number(expense.amount), 0)])), [data.projects, data.expenses]);
  const total = module === "projects" ? data.projects.length : module === "tasks" ? data.tasks.length : module === "inventory" ? data.inventory_items.length : module === "expenses" ? data.expenses.length : data.team_members.length;
  const lowCount = data.inventory_items.filter((item) => item.available_quantity <= item.minimum_stock).length;
  const expenseSum = data.expenses.reduce((sum, item) => sum + Number(item.amount), 0);

  function startCreate() {
    if (!canManage) return;
    setDialog({});
    const url = new URL(window.location.href); url.searchParams.delete("new"); window.history.replaceState({}, "", url);
  }

  async function updateTask(task: Task, status: Task["status"]) {
    await save("tasks", { project_id: task.project_id, title: task.title, description: task.description, status, priority: task.priority, assigned_to: task.assigned_to || "", due_date: task.due_date || "" }, task.id);
  }

  function downloadCsv() {
    const exportRows: string[][] = module === "expenses" ? [["Title", "Project", "Category", "Amount PKR", "Date", "Vendor", "Payment"], ...(rows as Expense[]).map((row) => [row.title, projectName(row.project_id), row.category, String(row.amount), row.expense_date, row.vendor, row.payment_status])] : module === "projects" ? [["Project", "Code", "Location", "Client", "Budget PKR", "Status", "Deadline"], ...(rows as Project[]).map((row) => [row.name, row.code, row.location, row.client_name, String(row.total_budget), row.status, row.expected_completion_date])] : rows.length ? [Object.keys(rows[0]), ...rows.map((row) => Object.values(row).map((value) => String(value ?? "")))] : [["No records"]];
    const csv = exportRows.map((line) => line.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `buildflow-${module}.csv`; anchor.click(); URL.revokeObjectURL(url);
  }

  return <div className="module-page">
    <section className="module-heading"><div><div className="eyebrow"><span className="live-dot"/> BUILDING BETTER, TOGETHER</div><h1>{title}</h1><p>{description}</p></div><div className="module-actions"><button className="button button-quiet" onClick={downloadCsv}><span>⇩</span> Export CSV</button>{canManage && <button className="button button-primary" onClick={startCreate}><Plus size={15}/> Add {singular}</button>}</div></section>
    {(module === "projects" || module === "tasks" || module === "expenses" || module === "inventory") && <div className="module-stat-row">{module === "projects" ? <><ModuleStat label="TOTAL PROJECTS" value={data.projects.length}/><ModuleStat label="ACTIVE" value={data.projects.filter((item) => item.status === "active").length}/><ModuleStat label="ON HOLD" value={data.projects.filter((item) => item.status === "on_hold").length}/><ModuleStat label="PORTFOLIO BUDGET" value={currency.format(data.projects.reduce((sum, item) => sum + Number(item.total_budget), 0))}/></> : module === "tasks" ? <><ModuleStat label="ALL TASKS" value={data.tasks.length}/><ModuleStat label="IN PROGRESS" value={data.tasks.filter((item) => item.status === "in_progress").length}/><ModuleStat label="FOR REVIEW" value={data.tasks.filter((item) => item.status === "review").length}/><ModuleStat label="COMPLETED" value={data.tasks.filter((item) => item.status === "completed").length}/></> : module === "inventory" ? <><ModuleStat label="MATERIAL ITEMS" value={data.inventory_items.length}/><ModuleStat label="LOW STOCK" value={lowCount}/><ModuleStat label="TOTAL UNITS" value={data.inventory_items.reduce((sum, item) => sum + Number(item.available_quantity), 0).toLocaleString()}/><ModuleStat label="INVENTORY VALUE" value={currency.format(data.inventory_items.reduce((sum, item) => sum + Number(item.available_quantity) * Number(item.unit_cost), 0))}/></> : <><ModuleStat label="RECORDED SPENDING" value={currency.format(expenseSum)}/><ModuleStat label="PAID" value={currency.format(data.expenses.filter((item) => item.payment_status === "paid").reduce((sum, item) => sum + Number(item.amount), 0))}/><ModuleStat label="PENDING" value={data.expenses.filter((item) => item.payment_status === "pending").length}/><ModuleStat label="OVERDUE" value={data.expenses.filter((item) => item.payment_status === "overdue").length}/></>}</div>}
    <div className="module-toolbar"><label className="module-search"><Search size={14}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${title.toLowerCase()}...`}/></label>
      {module === "projects" && <><select className="module-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All statuses</option>{["planning", "active", "on_hold", "completed"].map((value) => <option key={value} value={value}>{value.replace("_", " ")}</option>)}</select><select className="module-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="recent">Most recent</option><option value="deadline">Deadline</option><option value="budget">Highest budget</option></select></>}
      {module === "tasks" && <><select className="module-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All statuses</option>{["todo", "in_progress", "review", "completed"].map((value) => <option key={value} value={value}>{value.replace("_", " ")}</option>)}</select><div className="view-toggle"><button className={view === "table" ? "selected" : ""} onClick={() => setView("table")} aria-label="Table view"><List size={14}/></button><button className={view === "kanban" ? "selected" : ""} onClick={() => setView("kanban")} aria-label="Kanban view"><LayoutGrid size={14}/></button></div></>}
      {module === "inventory" && <select className="module-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All materials</option><option value="low">Low stock only ({lowCount})</option>{[...new Set(data.inventory_items.map((item) => item.category.toLowerCase()))].map((value) => <option key={value} value={value}>{value}</option>)}</select>}
      {module === "expenses" && <><select className="module-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All categories</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</select><select className="module-select" value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)}><option value="all">All payments</option>{["paid", "pending", "overdue"].map((value) => <option key={value} value={value}>{value}</option>)}</select></>}
      {module === "team" && <select className="module-select" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All roles</option>{["admin", "project_manager", "accountant", "site_supervisor"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select>}
      <span className="filters-count">{rows.length} of {total} {total === 1 ? singular : `${singular}s`}</span>
    </div>

    {module === "projects" && <div className="module-cards">{(rows as Project[]).map((project) => { const spent = projectTotals.get(project.id) || 0; return <Link key={project.id} className="project-card" href={`/projects/${project.id}`}><div className="project-card-head"><span className={`project-symbol ${project.status === "active" ? "symbol-orange" : project.status === "completed" ? "symbol-green" : "symbol-blue"}`}><Icon size={15}/></span><div><h3>{project.name}</h3><p>{project.location}</p></div><span className="card-menu">{project.code}</span></div><div className="project-card-meta"><span>CLIENT<b>{project.client_name || "—"}</b></span><span>BUDGET<b>{currency.format(Number(project.total_budget))}</b></span><span>SPENT<b>{currency.format(spent)}</b></span><span>DEADLINE<b>{project.expected_completion_date ? format(new Date(`${project.expected_completion_date}T00:00:00`), "dd MMM yyyy") : "Not set"}</b></span></div><div className="project-card-foot"><span className={`status-chip status-${project.status}`}>● {project.status.replace("_", " ")}</span><span>Open details <span>↗</span></span></div></Link>; })}{!rows.length && <Empty title="No projects found" onAdd={startCreate}/>}</div>}

      {module === "tasks" && view === "kanban" && <div className="kanban">{(["todo", "in_progress", "review", "completed"] as const).map((status) => <div className="kanban-column" key={status} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const task = data.tasks.find((item) => item.id === event.dataTransfer.getData("text/plain")); if (task && canManage) void updateTask(task, status); }}><div className="kanban-title">{status.replace("_", " ").replace(/^./, (s) => s.toUpperCase())}<span>{(rows as Task[]).filter((task) => task.status === status).length}</span></div>{(rows as Task[]).filter((task) => task.status === status).map((task) => <article className="kanban-card" key={task.id} draggable={canManage} onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)}><b>{task.title}</b><small>{projectName(task.project_id)}</small><div className="kanban-card-foot"><span className={`task-priority priority-${task.priority}`}>● {task.priority}</span>{canManage&&<button onClick={() => setDialog({ item: task })} aria-label="Edit task"><FilePenLine size={13}/></button>}</div></article>)}</div>)}</div>}

    {(module !== "projects" && !(module === "tasks" && view === "kanban")) && <div className="module-panel"><div className="table-wrap module-table-wrap"><table><thead><tr>{module === "tasks" ? <><th>TASK</th><th>PROJECT</th><th>ASSIGNEE</th><th>PRIORITY</th><th>STATUS</th><th>DUE DATE</th><th/></> : module === "inventory" ? <><th>MATERIAL</th><th>SKU / CATEGORY</th><th>SUPPLIER</th><th>ON HAND</th><th>UNIT COST</th><th>STOCK ACTION</th><th/></> : module === "expenses" ? <><th>EXPENSE</th><th>PROJECT</th><th>CATEGORY</th><th>AMOUNT</th><th>DATE</th><th>PAYMENT</th><th/></> : <><th>TEAM MEMBER</th><th>JOB TITLE</th><th>DEPARTMENT</th><th>EMAIL</th><th>ROLE</th><th/></>}</tr></thead><tbody>
      {module === "tasks" && (rows as Task[]).map((task) => <tr key={task.id}><td><span className="project-name"><b>{task.title}</b><small>{task.description}</small></span></td><td>{projectName(task.project_id)}</td><td>{data.team_members.find((member) => member.id === task.assigned_to)?.full_name || "Unassigned"}</td><td><span className={`task-priority priority-${task.priority}`}>● {task.priority}</span></td><td><select className={`inline-status status-${task.status}`} value={task.status} disabled={!canManage} onChange={(event) => void updateTask(task, event.target.value as Task["status"])}>{["todo", "in_progress", "review", "completed"].map((value) => <option value={value} key={value}>{value.replace("_", " ")}</option>)}</select></td><td>{task.due_date ? format(new Date(`${task.due_date}T00:00:00`), "dd MMM yyyy") : "—"}</td><td><RowActions onEdit={canManage ? () => setDialog({ item: task }) : undefined} onDelete={isAdmin ? () => void remove("tasks", task.id) : undefined}/></td></tr>)}
      {module === "inventory" && (rows as InventoryItem[]).map((item) => <tr key={item.id}><td><span className="project-name"><b>{item.name}</b><small>{item.category}</small></span></td><td>{item.sku}</td><td>{item.supplier || "—"}</td><td><span className={item.available_quantity <= item.minimum_stock ? "stock-low" : "stock-ok"}>{item.available_quantity} {item.unit}</span><small className="table-subline">Min {item.minimum_stock} {item.unit}</small></td><td className="inventory-value">{currency.format(Number(item.unit_cost))}</td><td>{canManage?<div className="adjust-inline"><input type="number" min="0.001" step="any" placeholder="Qty" value={adjustments[item.id] || ""} onChange={(event) => setAdjustments({ ...adjustments, [item.id]: event.target.value })}/><button title="Add stock" onClick={async () => { const amount = Number(adjustments[item.id]); if (amount > 0 && await adjustStock(item.id, amount, "purchase", "Stock receipt")) setAdjustments({ ...adjustments, [item.id]: "" }); }}><ArrowUp size={13}/></button><button title="Use stock" onClick={async () => { const amount = Number(adjustments[item.id]); if (amount > 0 && await adjustStock(item.id, -amount, "usage", "Site issue")) setAdjustments({ ...adjustments, [item.id]: "" }); }}><ArrowDown size={13}/></button></div>:<span className="muted-inline">No stock access</span>}</td><td><RowActions onEdit={canManage ? () => setDialog({ item }) : undefined} onDelete={isAdmin ? () => void remove("inventory_items", item.id) : undefined}/></td></tr>)}
      {module === "expenses" && (rows as Expense[]).map((expense) => <tr key={expense.id}><td><span className="project-name"><b>{expense.title}</b><small>{expense.vendor}</small></span></td><td>{projectName(expense.project_id)}</td><td className="capitalize">{expense.category}</td><td className="inventory-value">{currency.format(Number(expense.amount))}</td><td>{format(new Date(`${expense.expense_date}T00:00:00`), "dd MMM yyyy")}</td><td><span className={`status-chip payment-chip payment-${expense.payment_status}`}>{expense.payment_status}</span></td><td><RowActions onEdit={canManage ? () => setDialog({ item: expense }) : undefined} onDelete={isAdmin ? () => void remove("expenses", expense.id) : undefined}/></td></tr>)}
      {module === "team" && (rows as TeamMember[]).map((member) => <tr key={member.id}><td><span className="manager"><i className="person-avatar p1">{member.full_name.split(" ").map((part) => part[0]).join("").slice(0,2)}</i><span className="project-name"><b>{member.full_name}</b><small>{member.phone}</small></span></span></td><td>{member.job_title || "—"}</td><td>{member.department || "—"}</td><td>{member.email}</td><td><span className="role-chip">{member.role.replaceAll("_", " ")}</span></td><td>{isAdmin && <RowActions onEdit={() => setDialog({ item: member })} onDelete={() => void remove("team_members", member.id)}/>}</td></tr>)}
    </tbody></table>{!rows.length && <Empty title={`No ${title.toLowerCase()} found`} onAdd={(module !== "team" || isAdmin) ? startCreate : undefined}/>}</div></div>}
    {module === "projects" && !rows.length && <div className="module-panel"><Empty title="No projects found" onAdd={startCreate}/></div>}
    {dialog && <RecordDialog kind={kind} item={dialog.item} onClose={() => setDialog(null)}/>}
  </div>;
}

function ModuleStat({ label, value }: { label: string; value: string | number }) { return <div className="module-stat"><span>{label}</span><b>{value}</b></div>; }
function RowActions({ onEdit, onDelete }: { onEdit?: () => void; onDelete?: () => void }) { return <span className="row-actions">{onEdit&&<button onClick={onEdit} title="Edit" aria-label="Edit record"><FilePenLine size={14}/></button>}{onDelete && <button onClick={onDelete} title="Delete" aria-label="Delete record"><Trash2 size={14}/></button>}</span>; }
function Empty({ title, onAdd }: { title: string; onAdd?: () => void }) { return <div className="module-empty"><CirclePlus size={20}/><b>{title}</b><span>Adjust your filters, or add a new record to this workspace.</span>{onAdd && <button className="button button-quiet" onClick={onAdd}><Plus size={13}/> Add record</button>}</div>; }
