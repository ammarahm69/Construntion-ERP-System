import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { WorkspaceProvider } from "@/components/workspace-provider";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { getWorkspaceData } from "@/lib/workspace-data";
import { Toaster } from "sonner";

export default async function WorkspaceLayout({ children }: Readonly<{ children: ReactNode }>) {
  const data = await getWorkspaceData();
  return <WorkspaceProvider initialData={data} demo={!hasSupabaseConfig}><AppShell>{children}</AppShell><Toaster position="bottom-right" richColors/></WorkspaceProvider>;
}
