"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { organizationSchema, registrationSchema, signInSchema } from "@/lib/validations/schemas";

export type AuthState = { error?: string; success?: string };

export async function signInAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid email and password (at least 8 characters)." };
  try { getSupabaseConfig(); } catch { return { error: "Supabase is not configured yet. You can explore the demo workspace from the dashboard." }; }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.message };
  redirect("/");
}

export async function registerAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registrationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Add your name, a valid email, and a password with at least 8 characters." };
  try { getSupabaseConfig(); } catch { return { error: "Supabase is not configured. Add the project URL and anon key first." }; }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email: parsed.data.email, password: parsed.data.password, options: { data: { full_name: parsed.data.full_name } } });
  if (error) return { error: error.message };
  if (!data.session) return { success: "Check your email to verify your account, then sign in to create your workspace." };
  redirect("/onboarding");
}

export async function resetPasswordAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const email = z.email().safeParse(String(formData.get("email") || ""));
  if (!email.success) return { error: "Enter a valid email address." };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback?next=/reset-password` });
    return error ? { error: error.message } : { success: "If an account exists for that email, a password reset link is on its way." };
  } catch { return { error: "Password recovery is unavailable until Supabase is configured." }; }
}

export async function logoutAction() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch { /* Demo mode has no auth session. */ }
  redirect("/login");
}

export async function createWorkspaceAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = organizationSchema.safeParse({ name: formData.get("name"), seed_demo: formData.get("seed_demo") === "on" });
  if (!parsed.success) return { error: "Workspace name must be between 2 and 120 characters." };
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return { error: "Sign in again to finish creating your workspace." };
  const { data: existing } = await supabase.from("profiles").select("id,organization_id").eq("id", user.id).maybeSingle();
  if (existing) {
    // A previous onboarding attempt can create the workspace/profile before sample seeding fails.
    // Let the user retry that seed after the database migration has been repaired.
    if (parsed.data.seed_demo) {
      const [{ data: organization }, { data: projects }] = await Promise.all([
        supabase.from("organizations").select("is_demo_workspace").eq("id", existing.organization_id).maybeSingle(),
        supabase.from("projects").select("id").eq("organization_id", existing.organization_id).limit(1),
      ]);
      if (organization?.is_demo_workspace && projects?.length === 0) {
        const { error: seedError } = await supabase.rpc("seed_demo_workspace", { p_org: existing.organization_id });
        if (seedError) return { error: `Workspace exists, but sample records could not be added: ${seedError.message}` };
      }
    }
    redirect("/");
  }
  const { data: organization, error: organizationError } = await supabase.from("organizations").insert({ name: parsed.data.name, created_by: user.id, is_demo_workspace: parsed.data.seed_demo }).select("id").single();
  if (organizationError || !organization) return { error: organizationError?.message || "Could not create your workspace." };
  const name = String(user.user_metadata?.full_name || user.email?.split("@")[0] || "Workspace Admin");
  const { error: profileError } = await supabase.from("profiles").insert({ id: user.id, organization_id: organization.id, full_name: name, email: user.email || "", role: "admin" });
  if (profileError) {
    await supabase.from("organizations").delete().eq("id", organization.id);
    return { error: profileError.message };
  }
  if (parsed.data.seed_demo) {
    const { error: seedError } = await supabase.rpc("seed_demo_workspace", { p_org: organization.id });
    if (seedError) return { error: `Workspace created, but sample records could not be added: ${seedError.message}` };
  }
  redirect("/");
}

export async function updateWorkspaceNameAction(name: string): Promise<AuthState> {
  const parsed = organizationSchema.pick({ name: true }).safeParse({ name });
  if (!parsed.success) return { error: "Workspace name must be between 2 and 120 characters." };
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "Sign in to update workspace settings." };
    const { data: profile } = await supabase.from("profiles").select("organization_id,role").eq("id", user.id).single();
    if (!profile || profile.role !== "admin") return { error: "Only workspace admins can rename this organization." };
    const { error } = await supabase.from("organizations").update({ name: parsed.data.name }).eq("id", profile.organization_id);
    if (error) return { error: error.message };
    revalidatePath("/", "layout");
    return { success: "Workspace name updated." };
  } catch (error) { return { error: error instanceof Error ? error.message : "Workspace name could not be updated." }; }
}

export async function updatePasswordAction(_previous: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = z.object({ password: z.string().min(8).max(128), confirm: z.string() }).refine((value) => value.password === value.confirm, { path: ["confirm"], message: "Passwords do not match." }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Enter matching passwords." };
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "The reset link is invalid or has expired. Request a new one." };
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    return error ? { error: error.message } : { success: "Password updated. You can now sign in with your new password." };
  } catch (error) { return { error: error instanceof Error ? error.message : "Password could not be updated." }; }
}
