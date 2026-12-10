"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction, type AuthState } from "@/actions/auth";

const initial: AuthState = {};

export default function RegisterPage() {
  const [state, action, pending] = useActionState(registerAction, initial);
  return <><span className="auth-eyebrow">GET STARTED</span><h1>Create your account</h1><p className="auth-intro">Set up a workspace for your construction team.</p>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.success && <p className="form-success" role="status">{state.success}</p>}<form action={action} className="auth-form"><label>Full name<input name="full_name" autoComplete="name" placeholder="Your name" minLength={2} required/></label><label>Work email<input type="email" name="email" autoComplete="email" placeholder="you@company.com" required/></label><label>Password<input type="password" name="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} required/></label><button className="button button-primary auth-submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button></form><p className="auth-switch">Already have an account? <Link href="/login">Sign in</Link></p></>;
}
