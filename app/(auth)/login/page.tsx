"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, type AuthState } from "@/actions/auth";
import { hasSupabaseConfig } from "@/lib/supabase/config";

const initial: AuthState = {};

export default function LoginPage() {
  const [state, action, pending] = useActionState(signInAction, initial);
  return <><span className="auth-eyebrow">WELCOME BACK</span><h1>Sign in to BuildFlow</h1><p className="auth-intro">Your projects, people and progress in one place.</p>{!hasSupabaseConfig && <div className="demo-notice"><b>Demo workspace</b><span>Supabase is not configured yet. Explore the app with realistic sample data.</span><Link href="/">Open demo workspace →</Link></div>}{state.error && <p className="form-error" role="alert">{state.error}</p>}<form action={action} className="auth-form"><label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@company.com" required/></label><label>Password<input type="password" name="password" autoComplete="current-password" placeholder="At least 8 characters" minLength={8} required/></label><div className="auth-form-meta"><span>Secure workspace access</span><Link href="/forgot-password">Forgot password?</Link></div><button className="button button-primary auth-submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button></form><p className="auth-switch">New to BuildFlow? <Link href="/register">Create an account</Link></p></>;
}
