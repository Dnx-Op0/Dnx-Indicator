export type DividendCalendarEvent = {
  eventId: string;
  name: string;
  symbol: string;
  exchangeSymbol: string;
  sourceExchange: "NSE" | "BSE";
  sourceUpdatedAt: string;
  sourceUrl: string;
  sourceDescription: string;
  dividend: number | null;
  type: "Interim" | "Final" | "Special" | "Dividend";
  announcement: string;
  exDate: string;
  recordDate: string;
  paymentDate: string;
};

export type DividendCompany = {
  name: string;
  symbol: string;
  exchangeSymbol?: string;
  sourceExchange?: "NSE" | "BSE";
  sourceUpdatedAt?: string;
  sourceUrl?: string;
  sourceDescription?: string;
  eventId?: string;
  sourceProvider?: string;
  verificationStatus?: string;
  yieldAsOf?: string;
  yieldPeriodStart?: string;
  yieldPriceExchange?: "NSE" | "BSE";
  sector: string;
  marketCap: number | null;
  yield: number | null;
  dividend: number | null;
  type: "Interim" | "Final" | "Special" | "Dividend";
  announcement: string;
  exDate: string;
  recordDate: string;
  paymentDate: string;
  payout: number | null;
  manualUpdateAt?: string;
  manualSourceUrl?: string;
  calendarEvents?: DividendCalendarEvent[];
};

export const companies: DividendCompany[] = [];

export type MarketIndex = { name: string; value: string; change: string; up: boolean; points: number[]; asOf: string };
export const marketIndices: MarketIndex[] = [];

export const dashboardStats = { upcomingDividends: "", exDatesToday: "", exDatesThisWeek: "", highestDividend: "", highestYield: "" };

export const reportTotals = { annualIncome: "", monthlyAverage: "", incomeSources: "", energyShare: "", previousIncome: "", olderIncome: "", highestMonth: "" };

export const dividendHistory: Array<{ year: string; income: number }> = [];

export const monthlyDistribution: Array<{ month: string; amount: number }> = [];

export const sectorDistribution: Array<{ name: string; value: number; color: string }> = [];

export const announcements: Array<{ company: string; symbol: string; title: string; amount: string; date: string; tone: string }> = [];
