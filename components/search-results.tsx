"use client";

import Link from "next/link";
import { ArrowUpRight, Building2, CheckSquare, Package, Users, Wallet } from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";

export function SearchResults({ query }: { query: string }) {
  const { data } = useWorkspace();
  const q = query.trim().toLowerCase();
  const matches = [
    ...data.projects.filter((item) => `${item.name} ${item.code} ${item.location} ${item.client_name}`.toLowerCase().includes(q)).map((item) => ({ type: "Project", title: item.name, detail: `${item.code} · ${item.location}`, href: `/projects/${item.id}`, icon: Building2 })),
    ...data.tasks.filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(q)).map((item) => ({ type: "Task", title: item.title, detail: data.projects.find((project) => project.id === item.project_id)?.name || "Unassigned project", href: "/tasks", icon: CheckSquare })),
    ...data.inventory_items.filter((item) => `${item.name} ${item.sku} ${item.category} ${item.supplier}`.toLowerCase().includes(q)).map((item) => ({ type: "Material", title: item.name, detail: `${item.sku} · ${item.supplier}`, href: "/inventory", icon: Package })),
    ...data.expenses.filter((item) => `${item.title} ${item.vendor} ${item.category}`.toLowerCase().includes(q)).map((item) => ({ type: "Expense", title: item.title, detail: `${item.category} · PKR ${Number(item.amount).toLocaleString("en-PK")}`, href: "/expenses", icon: Wallet })),
    ...data.team_members.filter((item) => `${item.full_name} ${item.email} ${item.job_title} ${item.department}`.toLowerCase().includes(q)).map((item) => ({ type: "Team member", title: item.full_name, detail: `${item.job_title} · ${item.email}`, href: "/team", icon: Users })),
  ];
  return <div className="module-page"><section className="module-heading"><div><div className="eyebrow"><span className="live-dot"/> WORKSPACE SEARCH</div><h1>Search results</h1><p>Matches for “{query}” across projects, tasks, inventory, expenses and team.</p></div></section><div className="search-results-panel">{matches.map((item, index) => { const Icon = item.icon; return <Link href={item.href} className="search-result" key={`${item.type}-${index}`}><span className="search-result-icon"><Icon size={16}/></span><span><small>{item.type}</small><b>{item.title}</b><em>{item.detail}</em></span><ArrowUpRight size={14}/></Link>; })}{matches.length === 0 && <div className="module-empty"><b>No matching records</b><span>Try a different name, code, material, vendor or team member.</span></div>}</div></div>;
}
