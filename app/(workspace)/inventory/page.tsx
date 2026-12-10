import { ModuleView } from "@/components/module-view";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ q?: string; new?: string }> }) {
  const params = await searchParams;
  return <ModuleView module="inventory" initialQuery={params.q || ""} openOnLoad={params.new === "1"}/>;
}
