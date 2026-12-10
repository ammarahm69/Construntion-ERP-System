"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, CalendarDays } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, startOfMonth, subMonths } from "date-fns";
import { useWorkspace } from "@/components/workspace-provider";

const currency = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });
const colors = ["#ff8247", "#6e89d6", "#57ad7d", "#e7ae4b", "#a585d2", "#56a8ad"];

export function ReportsView() {
  const { data } = useWorkspace();
  const [projectId, setProjectId] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const expenses = data.expenses.filter((expense) => (projectId === "all" || expense.project_id === projectId) && (!fromDate || expense.expense_date >= fromDate) && (!toDate || expense.expense_date <= toDate));
  const projects = data.projects.filter((project) => projectId === "all" || project.id === projectId);
  const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const totalBudget = projects.reduce((sum, project) => sum + Number(project.total_budget), 0);
  const categoryData = useMemo(() => ["materials", "labour", "equipment", "transportation", "utilities", "other"].map((category, i) => ({ name: category, amount: expenses.filter((expense) => expense.category === category).reduce((sum, expense) => sum + Number(expense.amount), 0), color: colors[i] })), [expenses]);
  const projectData = projects.map((project) => ({ name: project.code, budget: Number(project.total_budget), actual: expenses.filter((expense) => expense.project_id === project.id).reduce((sum, expense) => sum + Number(expense.amount), 0) }));
  const monthlyData = Array.from({ length: 6 }, (_, i) => { const month = startOfMonth(subMonths(new Date(), 5 - i)); const next = startOfMonth(subMonths(new Date(), 4 - i)); return { month: format(month, "MMM"), amount: expenses.filter((expense) => { const date = new Date(`${expense.expense_date}T00:00:00`); return date >= month && date < next; }).reduce((sum, expense) => sum + Number(expense.amount), 0) }; });
  const completedTasks = data.tasks.filter((task) => (projectId === "all" || task.project_id === projectId) && task.status === "completed").length;
  const totalTasks = data.tasks.filter((task) => projectId === "all" || task.project_id === projectId).length;
  const inventoryValue = data.inventory_items.reduce((sum, item) => sum + item.available_quantity * item.unit_cost, 0);

  function exportCsv() {
    const rows = [["Expense", "Project", "Category", "Amount PKR", "Date", "Vendor", "Payment status"], ...expenses.map((expense) => [expense.title, data.projects.find((project) => project.id === expense.project_id)?.name || "Unassigned", expense.category, String(expense.amount), expense.expense_date, expense.vendor, expense.payment_status])];
    const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "buildflow-report.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  return <div className="module-page"><section className="module-heading"><div><div className="eyebrow"><span className="live-dot"/> FINANCIAL &amp; PROJECT INSIGHTS</div><h1>Reports</h1><p>Understand delivery, spending and materials across your portfolio.</p></div><div className="module-actions"><button className="button button-primary" onClick={exportCsv}><ArrowDownToLine size={14}/> Export filtered CSV</button></div></section>
    <div className="report-toolbar"><label className="report-filter"><CalendarDays size={13}/><span>From</span><input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)}/></label><label className="report-filter"><span>To</span><input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)}/></label><select className="module-select" value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="all">All projects</option>{data.projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select><span className="filters-count">{expenses.length} expense records</span></div>
    <section className="module-stat-row"><ReportStat label="FILTERED SPENDING" value={currency.format(totalExpenses)}/><ReportStat label="PROJECT BUDGET" value={currency.format(totalBudget)}/><ReportStat label="TASKS COMPLETED" value={`${completedTasks} / ${totalTasks}`}/><ReportStat label="INVENTORY VALUE" value={currency.format(inventoryValue)}/></section>
    <section className="report-grid"><article className="panel"><div className="panel-heading"><div><span className="panel-label">SPENDING TREND</span><h2>Monthly expenses</h2></div></div><div className="report-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyData} margin={{top:10,right:10,left:8,bottom:0}}><CartesianGrid stroke="#eeeeec" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:"#999",fontSize:10}}/><YAxis axisLine={false} tickLine={false} width={55} tickFormatter={(n)=>new Intl.NumberFormat("en-PK",{notation:"compact",maximumFractionDigits:0}).format(n)} tick={{fill:"#999",fontSize:9}}/><Tooltip formatter={(value)=>currency.format(Number(value))}/><Bar dataKey="amount" name="Expenses" fill="#ff8247" radius={[5,5,0,0]} maxBarSize={30}/></BarChart></ResponsiveContainer></div></article>
      <article className="panel"><div className="panel-heading"><div><span className="panel-label">COST BREAKDOWN</span><h2>Expenses by category</h2></div></div>{categoryData.some((item)=>item.amount>0)?<div className="report-pie-wrap"><div className="report-pie"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData.filter((item)=>item.amount>0)} dataKey="amount" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={3} stroke="none">{categoryData.filter((item)=>item.amount>0).map((item)=><Cell key={item.name} fill={item.color}/>)}</Pie><Tooltip formatter={(value)=>currency.format(Number(value))}/></PieChart></ResponsiveContainer></div><div className="category-legend">{categoryData.map((item)=><div key={item.name}><span><i style={{background:item.color}}/>{item.name}</span><b>{currency.format(item.amount)}</b></div>)}</div></div>:<ReportEmpty detail="Expense categories will appear here when you add records."/>}</article>
      <article className="panel report-wide"><div className="panel-heading"><div><span className="panel-label">BUDGET CONTROL</span><h2>Project budget vs actual</h2></div></div>{projectData.length?<div className="report-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={projectData} margin={{top:10,right:10,left:8,bottom:0}}><CartesianGrid stroke="#eeeeec" strokeDasharray="3 5" vertical={false}/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:"#999",fontSize:9}}/><YAxis axisLine={false} tickLine={false} width={55} tickFormatter={(n)=>new Intl.NumberFormat("en-PK",{notation:"compact",maximumFractionDigits:0}).format(n)} tick={{fill:"#999",fontSize:9}}/><Tooltip formatter={(value)=>currency.format(Number(value))}/><Bar dataKey="budget" name="Budget" fill="#f5d6c5" radius={[4,4,0,0]} maxBarSize={26}/><Bar dataKey="actual" name="Actual expenses" fill="#ff8247" radius={[4,4,0,0]} maxBarSize={26}/></BarChart></ResponsiveContainer></div>:<ReportEmpty detail="Create projects to compare approved budgets and actual expenses."/>}</article>
      <article className="panel report-wide"><div className="panel-heading"><div><span className="panel-label">PROJECT PERFORMANCE</span><h2>Portfolio overview</h2></div></div><div className="table-wrap"><table><thead><tr><th>PROJECT</th><th>STATUS</th><th>BUDGET</th><th>SPENT</th><th>REMAINING</th><th>TASKS DONE</th></tr></thead><tbody>{projects.map((project)=>{const spent=expenses.filter((expense)=>expense.project_id===project.id).reduce((sum,expense)=>sum+Number(expense.amount),0);const linked=data.tasks.filter((task)=>task.project_id===project.id);const done=linked.filter((task)=>task.status==="completed").length;return <tr key={project.id}><td><Link className="report-project-link" href={`/projects/${project.id}`}>{project.name} <ArrowUpRight size={11}/></Link></td><td><span className={`status-chip status-${project.status}`}>{project.status.replace("_"," ")}</span></td><td>{currency.format(project.total_budget)}</td><td>{currency.format(spent)}</td><td>{currency.format(project.total_budget-spent)}</td><td>{done} / {linked.length}</td></tr>})}</tbody></table></div></article>
    </section>
  </div>;
}

function ReportStat({label,value}:{label:string;value:string}){return <div className="module-stat"><span>{label}</span><b>{value}</b></div>}
function ReportEmpty({detail}:{detail:string}){return <div className="report-empty"><b>Nothing to report yet</b><span>{detail}</span></div>}
