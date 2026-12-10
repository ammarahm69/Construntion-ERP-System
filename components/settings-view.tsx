"use client";

import { useState, type FormEvent } from "react";
import { Building2, Check, CircleHelp, LockKeyhole, Mail, ShieldCheck, Users } from "lucide-react";
import { useWorkspace } from "@/components/workspace-provider";

export function SettingsView() {
  const { data, demo, renameWorkspace } = useWorkspace();
  const [name, setName] = useState(data.organization.name);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await renameWorkspace(name.trim())) { setEditing(false); setSaved(true); window.setTimeout(() => setSaved(false), 2500); }
  }

  return <div className="module-page"><section className="module-heading"><div><div className="eyebrow"><span className="live-dot"/> WORKSPACE PREFERENCES</div><h1>Settings</h1><p>Manage your organization details and access.</p></div></section><div className="settings-grid"><section className="module-panel settings-section"><div className="settings-section-title"><span className="settings-icon"><Building2 size={17}/></span><div><b>Organization</b><small>Workspace details and local preferences</small></div></div><form className="settings-form" onSubmit={submit}><label>Workspace name<div className="settings-input-row"><input value={name} onChange={(event)=>setName(event.target.value)} disabled={!editing || (data.currentUser.role !== "admin" && !demo)}/>{editing ? <button className="button button-primary" type="submit">Save changes</button> : <button className="button button-quiet" type="button" onClick={()=>setEditing(true)} disabled={data.currentUser.role !== "admin" && !demo}>Edit</button>}</div></label>{saved && <span className="form-success inline-success"><Check size={13}/> Workspace updated</span>}</form><div className="settings-detail-row"><span>Workspace type</span><b>{data.organization.is_demo_workspace || demo ? "Demo workspace" : "Private workspace"}</b></div><div className="settings-detail-row"><span>Default currency</span><b>PKR · Pakistani Rupee</b></div><div className="settings-detail-row"><span>Time zone</span><b>Asia/Karachi</b></div></section>
    <section className="module-panel settings-section"><div className="settings-section-title"><span className="settings-icon"><ShieldCheck size={17}/></span><div><b>Access &amp; security</b><small>Workspace membership and data access</small></div></div><div className="settings-detail-row"><span>Signed in as</span><b>{data.currentUser.full_name}</b></div><div className="settings-detail-row"><span>Email</span><b>{data.currentUser.email}</b></div><div className="settings-detail-row"><span>Your role</span><b className="role-chip">{data.currentUser.role.replaceAll("_", " ")}</b></div><div className="settings-detail-row"><span>Team directory</span><b>{data.team_members.length} people</b></div><p className="settings-note"><LockKeyhole size={14}/>{demo ? "Demo records stay in this browser. Configure Supabase to enable authenticated, tenant-isolated workspaces." : "Workspace data is protected by Supabase authentication and organization Row Level Security policies."}</p></section>
    <section className="module-panel settings-section"><div className="settings-section-title"><span className="settings-icon"><Users size={17}/></span><div><b>People &amp; roles</b><small>Workspace administrators control team roles</small></div></div><p className="settings-body">Roles are managed from the <a href="/team">Team</a> directory. Administrators can add members and set workspace roles for project managers, accountants, and site supervisors.</p><a className="button button-quiet settings-cta" href="/team">Manage team members <Users size={14}/></a></section>
    <section className="module-panel settings-section"><div className="settings-section-title"><span className="settings-icon"><CircleHelp size={17}/></span><div><b>Help &amp; support</b><small>Get assistance with your workspace</small></div></div><p className="settings-body">For setup help, contact the BuildFlow workspace administrator or email our support team.</p><a className="button button-quiet settings-cta" href="mailto:support@buildflow.example"><Mail size={14}/> Contact support</a></section></div></div>;
}
