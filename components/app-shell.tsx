"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, BarChart3, Bell, Building2, CheckSquare, ChevronLeft, ChevronRight, CircleHelp, LayoutDashboard, LogOut, Menu, Package, Plus, Search, Settings, Users, Wallet } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { useWorkspace } from "@/components/workspace-provider";

const sections = [
  { title: "WORKSPACE", links: [{ href: "/", label: "Overview", icon: LayoutDashboard }, { href: "/projects", label: "Projects", icon: Building2 }, { href: "/tasks", label: "Tasks", icon: CheckSquare }, { href: "/inventory", label: "Inventory", icon: Package }, { href: "/expenses", label: "Expenses", icon: Wallet }, { href: "/team", label: "Team", icon: Users }] },
  { title: "INSIGHTS", links: [{ href: "/reports", label: "Reports", icon: BarChart3 }, { href: "/settings", label: "Settings", icon: Settings }] },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, demo } = useWorkspace();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);
  const [noticesOpen, setNoticesOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const initials = data.currentUser.full_name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const canCreateProject = ["admin", "project_manager"].includes(data.currentUser.role);
  const canCreateTaskOrStock = ["admin", "project_manager", "site_supervisor"].includes(data.currentUser.role);
  const canCreateExpense = ["admin", "project_manager", "accountant"].includes(data.currentUser.role);
  const quickItems = [...(canCreateProject ? [["Project", "/projects?new=1"]] : []), ...(canCreateTaskOrStock ? [["Task", "/tasks?new=1"], ["Material", "/inventory?new=1"]] : []), ...(canCreateExpense ? [["Expense", "/expenses?new=1"]] : [])];

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchInput.current?.focus(); }
      if (event.key === "Escape") { setQuickOpen(false); setNoticesOpen(false); setMobileOpen(false); }
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = search.trim();
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : pathname);
  }

  return <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand-row"><Link className="brand" href="/"><span className="brand-mark"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 24V12l10-6 10 6v12h-6v-7h-8v7H6Z"/><path d="M12 17h8M16 13v8"/></svg></span><span className="brand-copy"><b>BuildFlow</b><small>CONSTRUCTION ERP</small></span></Link><button className="collapse-button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={15}/> : <ChevronLeft size={15}/>}</button></div>
      <div className="workspace-picker"><span className="workspace-avatar">{data.organization.name.slice(0, 1).toUpperCase()}</span><span className="workspace-info"><b>{data.organization.name}</b><small>{demo || data.organization.is_demo_workspace ? "DEMO WORKSPACE" : "TEAM WORKSPACE"}</small></span><span className="workspace-arrow">⌄</span></div>
      <div className="sidebar-nav">{sections.map((section) => <div className="nav-section" key={section.title}><div className="side-label"><span>{section.title}</span><span className="side-label-line" /></div>{section.links.map(({ href, label, icon: Icon }) => { const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`); return <Link key={href} href={href} title={collapsed ? label : undefined} onClick={() => setMobileOpen(false)} className={`nav-item ${active ? "active" : ""}`}><span className="nav-icon"><Icon size={16} strokeWidth={1.8}/></span><span className="nav-text">{label}</span>{label === "Projects" && <span className="nav-badge">{data.projects.length.toString().padStart(2,"0")}</span>}</Link>; })}</div>)}</div>
      <div className="sidebar-spacer" />
      <div className="help-card"><span className="help-orb"><CircleHelp size={15}/></span><b>Need a hand?</b><small>Visit our help center</small><a href="mailto:support@buildflow.example" aria-label="Email support">↗</a></div>
      <div className="profile"><span className="avatar avatar-you">{initials}</span><span className="profile-copy"><b>{data.currentUser.full_name}</b><small>{data.currentUser.role.replaceAll("_", " ")}</small></span><form action={logoutAction}><button className="logout-button" title="Sign out" aria-label="Sign out"><LogOut size={15}/></button></form></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={19}/></button><div className="crumb"><span>Workspace</span><i>/</i><b>{pathname === "/" ? "Overview" : pathname.split("/")[1]?.replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase())}</b></div><div className="top-actions"><form className="search-box" onSubmit={submitSearch}><Search size={15}/><input ref={searchInput} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this workspace..." aria-label="Search workspace"/><kbd>⌘ K</kbd></form><div className="popover-wrap"><button className="icon-button" onClick={() => setNoticesOpen(!noticesOpen)} aria-label="Recent activity"><Bell size={16}/>{data.activities.length > 0 && <span className="notification-dot"/>}</button>{noticesOpen && <div className="popover notification-popover"><b>Recent activity</b>{data.activities.slice(0,3).map((activity) => <span key={activity.id}>{activity.actor} {activity.action} <strong>{activity.target}</strong></span>)}</div>}</div><span className="top-divider"/><span className="avatar avatar-top">{initials}</span>{quickItems.length>0&&<div className="popover-wrap"><button className="button button-primary quick-add" onClick={() => setQuickOpen(!quickOpen)}><Plus size={15}/> Quick add</button>{quickOpen && <div className="popover quick-popover">{quickItems.map(([label,href]) => <Link key={label} href={href} onClick={() => setQuickOpen(false)}><Plus size={13}/>{label}</Link>)}</div>}</div>}</div></header>
      {(demo || data.organization.is_demo_workspace) && <div className="demo-banner"><span><Activity size={14}/> DEMO DATA</span><p>{demo ? "This workspace uses sample records stored in this browser. Connect Supabase to create a private, persistent workspace." : "This organization was initialized with sample records. Add your own projects and remove the sample records as needed."}</p><Link href="/settings">Workspace settings</Link></div>}
      <div className="workspace-content">{children}</div>
    </main>
  </div>;
}
