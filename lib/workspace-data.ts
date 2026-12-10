import { redirect } from "next/navigation";
import { demoWorkspace } from "@/lib/demo-data";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { WorkspaceData } from "@/types/workspace";

export async function getWorkspaceData(): Promise<WorkspaceData> {
  if (!hasSupabaseConfig) return demoWorkspace;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("id, organization_id, full_name, email, role").eq("id", user.id).maybeSingle();
  if (profileError) throw new Error(`Could not load workspace profile: ${profileError.message}`);
  if (!profile) redirect("/onboarding");

  const [organizationResult, projectsResult, tasksResult, inventoryResult, expensesResult, membersResult, activitiesResult] = await Promise.all([
    supabase.from("organizations").select("id,name,is_demo_workspace").eq("id", profile.organization_id).single(),
    supabase.from("projects").select("*").eq("organization_id", profile.organization_id).order("created_at", { ascending: false }),
    supabase.from("tasks").select("*").eq("organization_id", profile.organization_id).order("due_date", { ascending: true }),
    supabase.from("inventory_items").select("*").eq("organization_id", profile.organization_id).order("name"),
    supabase.from("expenses").select("*").eq("organization_id", profile.organization_id).order("expense_date", { ascending: false }),
    supabase.from("team_members").select("*").eq("organization_id", profile.organization_id).order("full_name"),
    supabase.from("activity_logs").select("*").eq("organization_id", profile.organization_id).order("created_at", { ascending: false }).limit(8),
  ]);
  const resultError = [organizationResult, projectsResult, tasksResult, inventoryResult, expensesResult, membersResult, activitiesResult].find((result) => result.error)?.error;
  if (resultError) throw new Error(`Could not load workspace data: ${resultError.message}`);
  const logs = activitiesResult.data || [];
  const actorIds = [...new Set(logs.map((log) => log.actor_id).filter(Boolean))] as string[];
  const { data: actors } = actorIds.length ? await supabase.from("profiles").select("id,full_name").in("id", actorIds) : { data: [] as { id: string; full_name: string }[] };
  const actorNames = new Map((actors || []).map((actor) => [actor.id, actor.full_name]));
  return {
    organization: organizationResult.data,
    currentUser: { id: profile.id, full_name: profile.full_name, email: profile.email, role: profile.role },
    projects: projectsResult.data || [], tasks: tasksResult.data || [], inventory_items: inventoryResult.data || [], expenses: expensesResult.data || [], team_members: membersResult.data || [],
    activities: logs.map((log) => ({ id: log.id, actor: (log.actor_id && actorNames.get(log.actor_id)) || "BuildFlow team", action: log.action, target: String(log.details?.target || log.entity_type), created_at: log.created_at })),
  } as WorkspaceData;
}
