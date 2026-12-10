import { ModuleView } from "@/components/module-view";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ q?: string; new?: string }> }) {
  const params = await searchParams;
  return <ModuleView module="expenses" initialQuery={params.q || ""} openOnLoad={params.new === "1"}/>;
}
