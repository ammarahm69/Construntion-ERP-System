"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpRight, BriefcaseBusiness, CalendarDays, CircleDollarSign, Clock3, Package, Plus, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useWorkspace } from "@/components/workspace-provider";
import { format, formatDistanceToNow, isAfter, startOfMonth, subMonths } from "date-fns";
import type { Expense, Project } from "@/types/workspace";

const currency = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
const compactCurrency = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", notation: "compact", maximumFractionDigits: 1 });
const statusColors: Record<string, string> = { active: "#ff7838", planning: "#7890db", on_hold: "#e8ad47", completed: "#55ad7b" };
const projectColors: Record<string, string> = { active: "symbol-orange", planning: "symbol-blue", on_hold: "symbol-violet", completed: "symbol-green" };

function progressFor(project: Project, tasks: ReturnType<typeof useWorkspace>["data"]["tasks"]) {
  const linked = tasks.filter((task) => task.project_id === project.id);
  if (!linked.length) return 0;
  return Math.round(linked.filter((task) => task.status === "completed").length * 100 / linked.length);
}

function downloadCsv(expenses: Expense[]) {
  const lines = [["Expense", "Project", "Category", "Amount (PKR)", "Date", "Vendor", "Status"], ...expenses.map((expense) => [expense.title, expense.project_id || "Unassigned", expense.category, String(expense.amount), expense.expense_date, expense.vendor, expense.payment_status])];
  const csv = lines.map((line) => line.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = "buildflow-expenses.csv"; anchor.click(); URL.revokeObjectURL(url);
}

export function DashboardView({ query = "" }: { query?: string }) {
  const { data } = useWorkspace();
  const canCreateProject = ["admin", "project_manager"].includes(data.currentUser.role);
  const expensesTotal = data.expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const totalBudget = data.projects.reduce((sum, project) => sum + Number(project.total_budget), 0);
  const activeProjects = data.projects.filter((project) => project.status === "active").length;
  const remaining = totalBudget - expensesTotal;
  const filteredProjects = useMemo(() => data.projects.filter((project) => `${project.name} ${project.code} ${project.location} ${project.client_name}`.toLowerCase().includes(query.toLowerCase())).slice(0, 5), [data.projects, query]);
  const expenseChart = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const month = startOfMonth(subMonths(new Date(), 5 - index));
    const nextMonth = startOfMonth(subMonths(new Date(), 4 - index));
    const total = data.expenses.filter((expense) => { const date = new Date(`${expense.expense_date}T00:00:00`); return date >= month && date < nextMonth; }).reduce((sum, expense) => sum + Number(expense.amount), 0);
    return { month: format(month, "MMM"), budget: Math.round(totalBudget / 6), spent: total };
  }), [data.expenses, totalBudget]);
  const statusChart = useMemo(() => ["active", "planning", "on_hold", "completed"].map((status) => ({ name: status.replace("_", " "), value: data.projects.filter((project) => project.status === status).length, color: statusColors[status] })), [data.projects]);
  const upcoming = [...data.tasks].filter((task) => task.due_date && task.status !== "completed" && isAfter(new Date(`${task.due_date}T23:59:00`), new Date())).sort((a, b) => a.due_date.localeCompare(b.due_date)).slice(0, 4);
  const lowStock = data.inventory_items.filter((item) => Number(item.available_quantity) <= Number(item.minimum_stock)).slice(0, 4);
  const projectName = (id: string | null) => data.projects.find((project) => project.id === id)?.name || "Workspace";

  return <div className="content-wrap dashboard-wrap">
    <section className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> {format(new Date(), "EEEE, dd MMMM yyyy").toUpperCase()}</div><h1>Good morning, {data.currentUser.full_name.split(" ")[0]} <span className="wave">✦</span></h1><p>Here’s what’s happening across your projects today.</p></div><div className="welcome-actions"><button className="button button-quiet" onClick={() => downloadCsv(data.expenses)}><ArrowDownToLine size={14}/> Export report</button>{canCreateProject&&<Link className="button button-primary" href="/projects?new=1"><Plus size={15}/> New project</Link>}</div></section>

    <section className="stats-grid" aria-label="Workspace metrics">
      <Metric icon={<BriefcaseBusiness size={16}/>} tone="orange-soft" label="TOTAL PROJECTS" value={String(data.projects.length).padStart(2, "0")} helper={`${activeProjects} currently active`} href="/projects"/>
      <Metric icon={<Clock3 size={16}/>} tone="green-soft" label="ACTIVE PROJECTS" value={String(activeProjects).padStart(2, "0")} helper="across your workspace" href="/projects?status=active"/>
      <Metric icon={<CircleDollarSign size={16}/>} tone="blue-soft" label="TOTAL BUDGET" value={compactCurrency.format(totalBudget)} helper="approved project budgets" href="/reports"/>
      <Metric icon={<Wallet size={16}/>} tone="violet-soft" label="TOTAL EXPENSES" value={compactCurrency.format(expensesTotal)} helper={`${totalBudget ? Math.round(expensesTotal * 100 / totalBudget) : 0}% of total budget`} href="/expenses"/>
      <Metric icon={<CircleDollarSign size={16}/>} tone="green-soft" label="REMAINING BUDGET" value={compactCurrency.format(remaining)} helper="budget less recorded expenses" href="/reports"/>
    </section>

    <section className="overview-grid dashboard-overview">
      <article className="panel spending-panel"><div className="panel-heading"><div><span className="panel-label">FINANCIAL OVERVIEW</span><h2>Budget &amp; expenses</h2></div><Link className="text-link" href="/reports">View report <ArrowUpRight size={13}/></Link></div><div className="chart-summary"><strong>{currency.format(expensesTotal)}</strong><span className="summary-label">recorded expenses</span><span className="summary-separator"/><span className="summary-label">{data.expenses.length} records</span></div><div className="recharts-box"><ResponsiveContainer width="100%" height="100%"><BarChart data={expenseChart} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}><CartesianGrid stroke="#eeeeec" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#a0a0a0", fontSize: 10 }}/><YAxis axisLine={false} tickLine={false} width={53} tickFormatter={(value) => compactCurrency.format(value)} tick={{ fill: "#a0a0a0", fontSize: 9 }}/><Tooltip formatter={(value) => currency.format(Number(value))} contentStyle={{ border: "1px solid #eee", borderRadius: 9, fontSize: 11 }}/><Bar dataKey="budget" name="Monthly budget plan" fill="#f5d6c5" radius={[4,4,0,0]} maxBarSize={24}/><Bar dataKey="spent" name="Actual expenses" fill="#ff8247" radius={[4,4,0,0]} maxBarSize={24}/></BarChart></ResponsiveContainer></div><div className="chart-legend"><span><i className="legend-dot actual"/> Actual expenses</span><span><i className="legend-dot planned"/> Monthly budget plan</span></div></article>
      <article className="panel progress-panel"><div className="panel-heading"><div><span className="panel-label">PROJECT HEALTH</span><h2>Project status</h2></div><Link href="/projects" className="more-button" aria-label="View projects"><ArrowUpRight size={14}/></Link></div><div className="progress-highlight"><div className="donut-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusChart} dataKey="value" nameKey="name" innerRadius="72%" outerRadius="94%" paddingAngle={3} stroke="none">{statusChart.map((entry) => <Cell key={entry.name} fill={entry.color}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div><div className="progress-copy"><b>{activeProjects} active</b><span>{data.projects.length ? "Projects underway across your workspace." : "Add a project to start tracking progress."}</span><Link href="/projects">Project overview <ArrowUpRight size={12}/></Link></div></div><div className="status-list">{statusChart.map((entry) => <div key={entry.name}><span><i className="status-dot" style={{ background: entry.color }}/>{entry.name}</span><b>{entry.value} <small>projects</small></b></div>)}</div></article>
    </section>

    <section className="bottom-grid dashboard-bottom">
      <article className="panel projects-panel"><div className="panel-heading"><div><span className="panel-label">YOUR WORKSPACE</span><h2>Recent projects <span className="count-badge">{data.projects.length}</span></h2></div><Link className="text-link" href="/projects">View all projects <ArrowUpRight size={13}/></Link></div><div className="table-wrap"><table><thead><tr><th>PROJECT</th><th>STATUS</th><th>PROGRESS</th><th>BUDGET</th><th>DEADLINE</th></tr></thead><tbody>{filteredProjects.map((project) => { const progress = progressFor(project, data.tasks); return <tr key={project.id}><td><span className={`project-symbol ${projectColors[project.status]}`}><BriefcaseBusiness size={14}/></span><span className="project-name"><b><Link href={`/projects/${project.id}`}>{project.name}</Link></b><small>{project.location} · {project.code}</small></span></td><td><span className={`status-chip status-${project.status}`}>● {project.status.replace("_", " ")}</span></td><td><span className="table-progress"><i><b style={{ width: `${progress}%` }}/></i>{progress}%</span></td><td>{currency.format(Number(project.total_budget))}</td><td>{project.expected_completion_date ? format(new Date(`${project.expected_completion_date}T00:00:00`), "dd MMM yyyy") : "—"}</td></tr>; })}</tbody></table>{filteredProjects.length === 0 && <EmptyState title={query ? "No matching projects" : "No projects yet"} detail={query ? "Try another search term." : "Create your first project to see it here."}/>}</div></article>
      <article className="panel deadlines-panel"><div className="panel-heading"><div><span className="panel-label">STAY AHEAD</span><h2>Upcoming deadlines</h2></div><Link href="/tasks" className="more-button" aria-label="View tasks"><ArrowUpRight size={14}/></Link></div><div className="deadline-list">{upcoming.length ? upcoming.map((task) => <div className="deadline-item" key={task.id}><div className="date-tile"><b>{format(new Date(`${task.due_date}T00:00:00`), "dd")}</b><small>{format(new Date(`${task.due_date}T00:00:00`), "MMM").toUpperCase()}</small></div><div className="deadline-copy"><b>{task.title}</b><small>{projectName(task.project_id)}</small></div><span className="deadline-tag">{formatDistanceToNow(new Date(`${task.due_date}T23:59:00`), { addSuffix: true })}</span></div>) : <EmptyState title="No upcoming deadlines" detail="New task due dates will show here."/>}</div><Link className="deadline-footer" href="/tasks">See all tasks <span>→</span></Link></article>
    </section>
    <section className="dashboard-tertiary">
      <article className="panel"><div className="panel-heading"><div><span className="panel-label">SITE SUPPLIES</span><h2>Low stock materials</h2></div><Link className="text-link" href="/inventory">Open inventory <ArrowUpRight size={13}/></Link></div>{lowStock.length ? <div className="compact-list">{lowStock.map((item) => <div key={item.id}><span className="compact-icon"><Package size={15}/></span><span className="compact-name"><b>{item.name}</b><small>{item.sku}</small></span><span className="stock-count">{item.available_quantity} {item.unit}<small>Min {item.minimum_stock}</small></span></div>)}</div> : <EmptyState title="Stock levels look healthy" detail="Low-stock alerts will appear here."/>}</article>
      <article className="panel"><div className="panel-heading"><div><span className="panel-label">CASH FLOW</span><h2>Recent expenses</h2></div><Link className="text-link" href="/expenses">View all <ArrowUpRight size={13}/></Link></div>{data.expenses.slice(0, 4).length ? <div className="compact-list">{data.expenses.slice(0, 4).map((expense) => <div key={expense.id}><span className="compact-icon expense-icon"><Wallet size={15}/></span><span className="compact-name"><b>{expense.title}</b><small>{projectName(expense.project_id)} · {format(new Date(`${expense.expense_date}T00:00:00`), "dd MMM")}</small></span><span className="expense-amount">{currency.format(Number(expense.amount))}<small className={`payment-${expense.payment_status}`}>{expense.payment_status}</small></span></div>)}</div> : <EmptyState title="No expenses yet" detail="Approved spending will appear here."/>}</article>
      <article className="panel"><div className="panel-heading"><div><span className="panel-label">DELIVERY TRACKER</span><h2>Project progress</h2></div><Link className="more-button" href="/projects" aria-label="View project progress"><ArrowUpRight size={14}/></Link></div><div className="progress-mini-list">{data.projects.slice(0,4).map((project)=>{const progress=progressFor(project,data.tasks);return <Link href={`/projects/${project.id}`} key={project.id}><span className="progress-mini-name"><b>{project.name}</b><small>{project.code}</small></span><span className="progress-mini-bar"><i><b style={{width:`${progress}%`}}/></i><small>{progress}%</small></span></Link>})}{!data.projects.length&&<EmptyState title="No project progress yet" detail="Create a project and link tasks to track delivery."/>}</div></article>
      <article className="panel"><div className="panel-heading"><div><span className="panel-label">TEAM ACTIVITY</span><h2>Recent updates</h2></div><Link className="more-button" href="/reports" aria-label="View reports"><ArrowUpRight size={14}/></Link></div><div className="activity-list">{data.activities.slice(0, 4).map((activity) => <div key={activity.id}><span className="activity-avatar">{activity.actor.split(" ").map((part) => part[0]).join("").slice(0,2)}</span><p><b>{activity.actor}</b> {activity.action} <strong>{activity.target}</strong><small>{formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}</small></p></div>)}</div>{data.activities.length === 0 && <EmptyState title="No activity yet" detail="Workspace updates will appear here."/>}</article>
    </section>
    <footer className="page-footer"><span>© 2026 BuildFlow ERP</span><span>PKR · Asia/Karachi</span><Link href="/settings">Workspace settings</Link></footer>
  </div>;
}

function Metric({ icon, tone, label, value, helper, href }: { icon: ReactNode; tone: string; label: string; value: string; helper: string; href: string }) {
  return <Link className="stat-card metric-card" href={href}><div className="stat-top"><span className={`stat-icon ${tone}`}>{icon}</span><span className="stat-kicker">{label}</span><ArrowUpRight className="metric-arrow" size={14}/></div><div className="stat-value metric-value">{value}</div><div className="stat-foot"><span>{helper}</span></div></Link>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><CalendarDays size={18}/><b>{title}</b><span>{detail}</span></div>;
}
