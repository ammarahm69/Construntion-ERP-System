"use client";

import { useActionState } from "react";
import { createWorkspaceAction, type AuthState } from "@/actions/auth";
import { hasSupabaseConfig } from "@/lib/supabase/config";

const initial: AuthState = {};

export default function OnboardingPage() {
  const [state, action, pending] = useActionState(createWorkspaceAction, initial);
  if (!hasSupabaseConfig) return <><span className="auth-eyebrow">WORKSPACE SETUP</span><h1>Connect Supabase first</h1><p className="auth-intro">Add your Supabase URL and anon key to `.env.local`, then sign in to create an organization workspace.</p></>;
  return <><span className="auth-eyebrow">ONE LAST STEP</span><h1>Create your workspace</h1><p className="auth-intro">Your organization keeps project records private to your team.</p>{state.error && <p className="form-error" role="alert">{state.error}</p>}<form action={action} className="auth-form"><label>Organization name<input name="name" placeholder="e.g. Northstar Developments" minLength={2} maxLength={120} required/></label><label className="checkbox-label"><input type="checkbox" name="seed_demo" defaultChecked/><span><b>Add sample data</b><small>Start with demo projects, tasks, inventory, expenses and team records.</small></span></label><button className="button button-primary auth-submit" disabled={pending}>{pending ? "Setting up workspace…" : "Create workspace"}</button></form></>;
}
