import { NextResponse } from "next/server";
import type { MarketIndex } from "@/data/demo";

type ProviderIndex = {
  name?: unknown;
  value?: unknown;
  change?: unknown;
  up?: unknown;
  points?: unknown;
  asOf?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeIndex(value: unknown): MarketIndex | null {
  if (!isRecord(value)) return null;
  const row = value as ProviderIndex;
  if (typeof row.name !== "string" || !row.name.trim()) return null;
  if ((typeof row.value !== "string" && typeof row.value !== "number") || !Number.isFinite(Number(row.value))) return null;
  if ((typeof row.change !== "string" && typeof row.change !== "number") || !Number.isFinite(Number(String(row.change).replace("%", "")))) return null;
  if (typeof row.up !== "boolean") return null;
  const points = Array.isArray(row.points) && row.points.every((point) => typeof point === "number" && Number.isFinite(point))
    ? row.points
    : [];
  const asOf = typeof row.asOf === "string" && !Number.isNaN(Date.parse(row.asOf))
    ? new Date(row.asOf).toISOString()
    : "";
  if (!asOf) return null;
  return {
    name: row.name.trim(),
    value: String(row.value),
    change: String(row.change).includes("%") ? String(row.change) : `${row.change}%`,
    up: row.up,
    points,
    asOf,
  };
}

/**
 * Server-side adapter for a licensed market-data provider.
 * Provider response contract: { "indices": [{ "name", "value", "change", "up", "points", "asOf" }] }.
 */
export async function GET() {
  const endpoint = process.env.DNX_MARKET_DATA_URL;
  if (!endpoint) {
    return NextResponse.json({
      configured: false,
      indices: [],
      message: "Live market data is not configured. Add DNX_MARKET_DATA_URL for an authorized provider.",
    }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" && process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "The production market-data endpoint must use HTTPS." }, { status: 503 });
    }
    const headers = new Headers({ Accept: "application/json" });
    if (process.env.DNX_MARKET_DATA_TOKEN) {
      headers.set("Authorization", `Bearer ${process.env.DNX_MARKET_DATA_TOKEN}`);
    }
    const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`Market provider returned HTTP ${response.status}.`);
    const payload: unknown = await response.json();
    if (!isRecord(payload) || !Array.isArray(payload.indices)) {
      throw new Error('Market provider response must contain an "indices" array.');
    }
    const indices = payload.indices.map(normalizeIndex).filter((item): item is MarketIndex => item !== null);
    return NextResponse.json({
      configured: true,
      indices,
      receivedAt: new Date().toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load live market data.", error);
    return NextResponse.json({ configured: true, indices: [], error: "Live market data could not be loaded from the configured provider." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
