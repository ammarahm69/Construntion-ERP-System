"use client";

import Link from "next/link";
import { useActionState } from "react";
import { resetPasswordAction, type AuthState } from "@/actions/auth";

const initial: AuthState = {};

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(resetPasswordAction, initial);
  return <><span className="auth-eyebrow">ACCOUNT RECOVERY</span><h1>Reset your password</h1><p className="auth-intro">We’ll email a secure link if an account matches your address.</p>{state.error && <p className="form-error" role="alert">{state.error}</p>}{state.success && <p className="form-success" role="status">{state.success}</p>}<form action={action} className="auth-form"><label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@company.com" required/></label><button className="button button-primary auth-submit" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button></form><p className="auth-switch"><Link href="/login">← Back to sign in</Link></p></>;
}
