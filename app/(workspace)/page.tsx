import { DashboardView } from "@/components/dashboard-view";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <DashboardView query={q || ""}/>;
}
