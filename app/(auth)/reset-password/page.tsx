"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updatePasswordAction, type AuthState } from "@/actions/auth";

const initial: AuthState = {};

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState(updatePasswordAction, initial);
  return <><span className="auth-eyebrow">SECURE YOUR ACCOUNT</span><h1>Choose a new password</h1><p className="auth-intro">Use at least 8 characters for your BuildFlow account.</p>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.success && <p className="form-success" role="status">{state.success} <Link href="/login">Sign in</Link></p>}<form action={action} className="auth-form"><label>New password<input type="password" name="password" minLength={8} autoComplete="new-password" required/></label><label>Confirm password<input type="password" name="confirm" minLength={8} autoComplete="new-password" required/></label><button className="button button-primary auth-submit" disabled={pending}>{pending ? "Updating…" : "Update password"}</button></form></>;
}
