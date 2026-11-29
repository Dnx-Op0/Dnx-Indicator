# DNX INDICATES

### Every Dividend. Every Opportunity. One Platform.

**DNX INDICATES** is a responsive Indian dividend-intelligence dashboard designed to help users explore dividend information, analyze companies, track corporate actions, and manage their personal watchlists and portfolios.

Built using **Next.js, React, TypeScript, Tailwind CSS, Lucide React, and Recharts**, the platform provides an interactive and user-friendly experience for dividend research and analysis.

---

## 🚀 Technology Stack

- **Framework:** Next.js
- **Frontend:** React
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Charts:** Recharts
- **Database Foundation:** PostgreSQL and Prisma
- **Deployment:** Vercel
- **Persistent Storage:** Vercel Blob

---

## ✨ Features

### Dashboard & Market Intelligence
- Interactive dividend dashboard.
- Dividend calendar and dividend screener.
- Company directory and company analysis pages.
- Corporate actions tracking.
- Interactive financial charts and visualizations.

### Dividend Tools
- Dividend calculator.
- Company comparison.
- Dividend yield analysis.
- Dividend event tracking.

### Portfolio Management
- Personal portfolio management.
- Stock watchlist.
- Profile and display preferences.
- Dark and light themes.

### Developer Console
- Private developer authentication.
- Company fundamentals editor.
- Manual dividend update editor.
- NSE and BSE corporate-action CSV import.
- Dividend announcement and payment date management.
- Source links for manually updated information.

---

## 💻 Run Locally

Follow these steps to run the project on your computer.

### 1. Clone the Repository

```bash
git clone https://github.com/Dnx-Op0/Dnx-Indicator.git
```

### 2. Open the Project

```bash
cd Dnx-Indicator
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the following URL in your browser:

http://localhost:3000

### 5. Production Build

To create a production build:

```bash
npm run build
```

To start the production server:

```bash
npm start
```

To run ESLint:

```bash
npm run lint
```

---

## 🔐 Developer Console Setup

The project includes a private developer console for managing company records and dividend information.

### Phase 1: Configure Environment Variables

1. Copy `.env.example` to `.env.local`.
2. Generate a secure developer password hash:

```bash
node scripts/hash-developer-password.mjs
```

3. Copy the generated hash into `.env.local`:

```env
DNX_DEVELOPER_EMAIL=your-email@example.com
DNX_DEVELOPER_PASSWORD_HASH=your-generated-hash
DNX_DEVELOPER_SESSION_SECRET=your-random-secret
```

Use a random session secret containing at least 32 characters.

4. Restart the development server:

```bash
npm run dev
```

5. Open the developer login page:

http://localhost:3000/developer/login

### Security Features

- Signed developer sessions.
- HttpOnly cookies.
- SameSite-strict cookie protection.
- Eight-hour session expiration.
- Password verification using salted scrypt hashing.
- Protected developer routes.

The legacy `/owner` editor remains available for compatible installations.

**Important:** Never upload `.env`, `.env.local`, passwords, API keys, or session secrets to GitHub.

---

## 📊 Dividend Management

The developer dashboard provides separate editors for:

### Company Fundamentals
Manage existing company information and fundamentals.

### Manual Dividend Updates
Update the following information:

- Dividend per share.
- Dividend yield.
- Dividend type.
- Announcement date.
- Ex-dividend date.
- Record date.
- Payment date.
- Optional source links.

### Public Manual Updates Page

Every dividend saved through the manual editor is also listed publicly at `/manual-dividends` ("Manual Updates" in the sidebar). Visitors can search, filter by dividend type, sort, and export the entries to CSV. Each row shows the last-updated date and the source link, when one was provided, and is clearly labelled as manually entered and not independently verified.

### NSE & BSE CSV Import

The developer console supports importing official corporate-action CSV files.

Steps:

1. Download the appropriate equity dividend CSV from the official NSE or BSE website.
2. Open `/developer/dividends`.
3. Select the correct exchange.
4. Upload the CSV file.
5. Preview the imported information.
6. Select **Import and publish**.

The importer processes eligible equity dividend records, skips non-dividend entries, and preserves unavailable information instead of inventing values. It considers ex-dates from the previous 12 months through the next 12 months. When an issuer has multiple rows, it selects the nearest upcoming ex-date; if there is no upcoming event, it retains the most recent past event. Because the current public calendar data model stores one dividend event per exchange listing, it does not yet retain every separate dividend announcement for the same symbol.

Dual-listed companies are maintained as separate exchange listings.

---

## 🗄️ Database & Storage

The project includes a PostgreSQL and Prisma database foundation for future scheduled dividend synchronization.

### Local Development

Local development currently uses:

```text
data/owner-data.json
```

### Production Deployment

The Vercel deployment uses a private Vercel Blob store connected to:

- Production
- Preview
- Development

Saved developer changes are shared with public dividend pages.

Manually edited information is marked accordingly and is not independently verified.

---

## ⏰ Scheduled Dividend Synchronization

The project includes:

- PostgreSQL database schema.
- Prisma integration.
- Protected manual synchronization endpoint.
- Protected cron endpoint.
- Synchronization history.
- Notification storage.
- Vercel Cron schedules.

### Database Configuration

1. Create a PostgreSQL database.
2. Add the database connection string:

```env
DATABASE_URL=your_database_connection_string
```

3. Configure the cron secret:

```env
CRON_SECRET=your_random_secret
```

4. Apply the database migration after the initial migration is available:

```bash
npm run db:migrate:deploy
```

5. Deploy the project to Vercel.

### Vercel Cron

On the Vercel Hobby plan, the configured full synchronization schedule runs once daily at 16:00 India time (10:30 UTC).

More frequent scheduled checks require a suitable paid Vercel plan.

### Connect an Authorized Dividend Feed

The automatic synchronization adapter is implemented. It reads an authorized provider's JSON endpoint, matches NSE symbols and BSE scrip codes, creates missing company mappings, detects duplicate records, stores source references, and records changes in dividend revision history.

Configure these server-side Vercel environment variables (or local `.env.local`):

```env
DATABASE_URL=your_postgresql_connection_string
CRON_SECRET=your_random_cron_secret
DNX_DIVIDEND_FEED_URL=https://your-authorized-provider.example/api/dividends
DNX_DIVIDEND_FEED_TOKEN=your_provider_api_token
DNX_DIVIDEND_FEED_NAME=YOUR_PROVIDER_NAME
```

The provider endpoint must return JSON in this shape:

```json
{
  "records": [
    {
      "id": "provider-record-id",
      "exchange": "NSE",
      "symbol": "RELIANCE",
      "companyName": "Reliance Industries Limited",
      "amountPerShare": 6,
      "percentage": 60,
      "dividendType": "Interim",
      "financialYear": "2026-27",
      "announcementDate": "2026-10-20",
      "publishedAt": "2026-10-20T10:00:00+05:30",
      "exDate": "2026-11-05",
      "recordDate": "2026-11-06",
      "paymentDate": null,
      "status": "ANNOUNCED",
      "announcementUrl": "https://provider.example/announcement/123"
    }
  ]
}
```

Required fields are `exchange`, `symbol`, `amountPerShare`, and `announcementDate` (or `publishedAt`). Supported exchanges are NSE and BSE. Dates may be null when the provider has not announced them. The endpoint is called with a `mode=full` or `mode=incremental` query parameter and an optional Bearer token.

**Important:** The adapter does not scrape undocumented exchange endpoints or bypass data licensing. Obtain the endpoint and usage rights from your selected exchange or licensed provider. Keep all provider credentials in server-side environment variables; never put them in browser code or commit them to GitHub.

Until these variables and the PostgreSQL migration are configured, synchronization correctly reports `UNCONFIGURED`. The public read-only endpoint at `/api/dividends/upcoming` publishes future-dated records from the PostgreSQL sync store to the dashboard, dividend calendar, and corporate-actions page. It also accepts `?month=YYYY-MM` so calendar views can request a specific month without mixing events from other months; requests without this parameter continue to return all upcoming events from the current India date. It excludes cancelled and unverified records, keeps manual entries in their separate manual-dividends area, and returns the last successful sync time. The dashboard checks this endpoint on page load, when the browser regains focus, and every five minutes; the server-side scheduled sync still runs once daily at 16:00 IST. When the feed or database is not configured, the UI reports that live synchronization is unavailable and does not substitute bundled sample records.

---

## Live market data adapter

The dashboard includes a server-side adapter for an authorized market-data provider. It can publish NIFTY 50, SENSEX, BANK NIFTY and other indices when the configured provider supplies the normalized response documented below. It does not include an exchange data subscription or provider credentials. Individual stock quotes and historical financial series remain unavailable unless supplied by an additional supported data source.

## Live data configuration

DNX INDICATES no longer ships placeholder company, dividend, index-price, or historical-report figures as current data. Empty or unconfigured sources are shown as unavailable.

### Market indices provider

Configure these server-side environment variables in Vercel (or in your local `.env.local`):

- `DNX_MARKET_DATA_URL`: HTTPS endpoint for your licensed market-data provider.
- `DNX_MARKET_DATA_TOKEN`: optional bearer token for that provider. Keep it private; never expose it as a `NEXT_PUBLIC_*` variable.

The provider endpoint must return JSON in this normalized shape:

```json
{
  "indices": [
    {
      "name": "NIFTY 50",
      "value": 24123.45,
      "change": 0.42,
      "up": true,
      "points": [24000, 24040, 24100, 24123.45],
      "asOf": "2026-11-30T10:00:00+05:30"
    }
  ]
}
```

The server-side adapter at `/api/market/indices` validates the response and refreshes the dashboard every 60 seconds. The endpoint does not scrape undocumented exchange APIs or bypass provider licensing. No live index values appear until a provider URL and any required credentials are configured.

### Company and dividend records

Company records are loaded from the configured private owner-data store or imported through the developer console. The public company endpoint returns an empty list when no saved dataset exists; it no longer substitutes bundled sample companies. Automatically synchronized dividend announcements still require `DATABASE_URL` and an authorized `DNX_DIVIDEND_FEED_URL`. Manual dividend entries remain separate from the automatic verified feed.
