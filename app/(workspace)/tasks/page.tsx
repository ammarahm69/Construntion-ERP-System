import { ModuleView } from "@/components/module-view";

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ q?: string; new?: string }> }) {
  const params = await searchParams;
  return <ModuleView module="tasks" initialQuery={params.q || ""} openOnLoad={params.new === "1"}/>;
}
