import { ModuleView } from "@/components/module-view";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ q?: string; new?: string }> }) {
  const params = await searchParams;
  return <ModuleView module="projects" initialQuery={params.q || ""} openOnLoad={params.new === "1"}/>;
}
