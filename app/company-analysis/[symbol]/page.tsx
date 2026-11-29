import DashboardApp from "@/components/dashboard-app";

export const instant = false;

export default async function CompanyPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <DashboardApp section="company-detail" selectedSymbol={symbol} />;
}
