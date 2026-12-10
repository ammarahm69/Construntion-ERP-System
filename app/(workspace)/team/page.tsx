import { ModuleView } from "@/components/module-view";

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ q?: string; new?: string }> }) {
  const params = await searchParams;
  return <ModuleView module="team" initialQuery={params.q || ""} openOnLoad={params.new === "1"}/>;
}
