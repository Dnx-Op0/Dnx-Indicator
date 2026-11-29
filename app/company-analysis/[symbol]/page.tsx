import { notFound } from "next/navigation";
import DashboardApp from "@/components/dashboard-app";
import { companies as demoCompanies } from "@/data/demo";
import { getMongoDatabase } from "@/lib/mongodb";

export const instant = false;

export function generateStaticParams() {
  return demoCompanies.map((company) => ({ symbol: company.symbol }));
}

export default async function CompanyPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  const normalizedSymbol = decodeURIComponent(symbol).trim().toUpperCase();

  if (process.env.MONGODB_URI) {
    const db = await getMongoDatabase();
    const dataset = await db.collection("application_data").findOne(
      { _id: "owner-company-dataset", "companies.symbol": normalizedSymbol },
      { projection: { "companies.$": 1 } },
    );
    if (!dataset) notFound();
  } else if (!demoCompanies.some((company) => company.symbol.toUpperCase() === normalizedSymbol)) {
    notFound();
  }

  return <DashboardApp section="company-detail" selectedSymbol={normalizedSymbol} />;
}
