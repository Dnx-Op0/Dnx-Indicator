import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { NextResponse } from "next/server";
import { companies as demoCompanies, type DividendCompany } from "@/data/demo";
import { getMongoDatabase } from "@/lib/mongodb";
import { isOwnerRequest } from "@/lib/owner-auth";

const DATASET_ID = "owner-company-dataset";
const COLLECTION = "application_data";

type StorageStatus = {
  mode: "mongodb" | "local-file" | "demo-read-only";
  persistent: boolean;
  editable: boolean;
};

function ownerDataPath() {
  return resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DNX_OWNER_DATA_FILE ?? "data/owner-data.json");
}

function storageStatus(): StorageStatus {
  if (process.env.MONGODB_URI) return { mode: "mongodb", persistent: true, editable: true };
  if (process.env.NODE_ENV === "production") return { mode: "demo-read-only", persistent: false, editable: false };
  return { mode: "local-file", persistent: true, editable: true };
}

function validCompany(value: unknown): value is DividendCompany {
  if (!value || typeof value !== "object") return false;
  const company = value as Record<string, unknown>;
  const stringFields = ["name", "symbol", "sector", "announcement", "exDate", "recordDate", "paymentDate"];
  if (!stringFields.every((field) => typeof company[field] === "string")) return false;
  if (!(company.name as string).trim() || !(company.symbol as string).trim() || !(company.sector as string).trim()) return false;
  if (!["Interim", "Final", "Special", "Dividend"].includes(String(company.type))) return false;
  const numberFields = ["marketCap", "yield", "dividend", "payout"];
  if (!numberFields.every((field) => company[field] === null
    || (typeof company[field] === "number" && Number.isFinite(company[field]) && (company[field] as number) >= 0))) return false;
  if (company.manualUpdateAt !== undefined
    && (typeof company.manualUpdateAt !== "string" || Number.isNaN(Date.parse(company.manualUpdateAt)))) return false;
  if (company.manualSourceUrl !== undefined && typeof company.manualSourceUrl !== "string") return false;
  if (company.sourceUrl !== undefined && typeof company.sourceUrl !== "string") return false;
  if (company.sourceDescription !== undefined && typeof company.sourceDescription !== "string") return false;
  if (company.manualSourceUrl && !isHttpUrl(company.manualSourceUrl as string)) return false;
  if (company.sourceUrl && !isHttpUrl(company.sourceUrl as string)) return false;
  return ["announcement", "exDate", "recordDate", "paymentDate"].every((field) => {
    const date = (company[field] as string).trim();
    return date ? !Number.isNaN(Date.parse(date)) : Boolean(company.manualUpdateAt && field !== "exDate");
  }) && Boolean((company.exDate as string).trim());
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function validCompanyList(value: unknown): value is DividendCompany[] {
  if (!Array.isArray(value) || value.length > 5000 || !value.every(validCompany)) return false;
  const symbols = value.map((company) => company.symbol.trim().toUpperCase());
  return new Set(symbols).size === symbols.length;
}

async function loadCompanies() {
  if (process.env.MONGODB_URI) {
    const db = await getMongoDatabase();
    const stored = await db.collection(COLLECTION).findOne<{ companies?: unknown }>({ _id: DATASET_ID });
    if (!stored) return demoCompanies;
    if (!validCompanyList(stored.companies)) throw new Error("MongoDB company dataset contains invalid records.");
    return stored.companies;
  }

  if (process.env.NODE_ENV === "production") return demoCompanies;
  try {
    const contents = await readFile(ownerDataPath(), "utf8");
    const stored: unknown = JSON.parse(contents);
    if (!validCompanyList(stored)) throw new Error("Owner data file contains invalid company records.");
    return stored;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return demoCompanies;
    throw error;
  }
}

export async function GET() {
  try {
    return NextResponse.json({ companies: await loadCompanies(), storage: storageStatus() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Could not read DNX company data.", error);
    return NextResponse.json({ error: "Could not load company data." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!isOwnerRequest(request)) {
    return NextResponse.json({ error: "Owner access is required to update company data." }, { status: 401 });
  }

  let body: { companies?: unknown };
  try {
    body = await request.json() as { companies?: unknown };
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!validCompanyList(body.companies)) {
    return NextResponse.json({ error: "Company data is invalid. Check required fields, available metrics, dates, and duplicate symbols." }, { status: 400 });
  }

  const storage = storageStatus();
  if (!storage.editable) {
    return NextResponse.json({ error: "MongoDB is not configured. Add MONGODB_URI before publishing production edits." }, { status: 503 });
  }

  if (storage.mode === "mongodb") {
    try {
      const db = await getMongoDatabase();
      await db.collection(COLLECTION).replaceOne(
        { _id: DATASET_ID },
        { _id: DATASET_ID, companies: body.companies, updatedAt: new Date() },
        { upsert: true },
      );
      return NextResponse.json({ companies: body.companies, storage }, {
        headers: { "Cache-Control": "no-store" },
      });
    } catch (error) {
      console.error("Could not save DNX company data to MongoDB.", error);
      return NextResponse.json({ error: "Could not save company data to MongoDB." }, { status: 503 });
    }
  }

  const path = ownerDataPath();
  const temporaryPath = `${path}.${Date.now()}.tmp`;
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(temporaryPath, `${JSON.stringify(body.companies, null, 2)}\\n`, { encoding: "utf8", flag: "wx" });
    await rename(temporaryPath, path);
    return NextResponse.json({ companies: body.companies, storage }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Could not save DNX owner data.", error);
    return NextResponse.json({ error: "Could not save company data to the configured data file." }, { status: 500 });
  }
}
