# 🛒 PriceCompare

A full-stack price comparison app that queries **Google Shopping via SerpAPI** in real time, caches results in **Supabase**, and displays them in a clean dark-mode React UI with smart deal scoring, buyer profiles, and a price history chart.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, React Router, Recharts |
| Backend | Node.js, Express |
| Data Source | SerpAPI — Google Shopping (`engine=google_shopping`, India-localised) |
| Database | Supabase (PostgreSQL) |
| Deploy | Vercel (client) + Render (server) |

---

## Project Structure

```
pricecompare/
├── client/                   # React frontend (Vite)
│   └── src/
│       ├── components/
│       │   ├── SearchBar.jsx
│       │   ├── ProductCard.jsx
│       │   ├── SkeletonCard.jsx
│       │   ├── ComparisonTable.jsx
│       │   └── PriceChart.jsx
│       ├── pages/
│       │   ├── Home.jsx
│       │   └── ProductDetail.jsx
│       └── utils/
│           ├── api.js
│           └── valueScore.js       # Deal scoring, badges, smart insights
└── server/                   # Express API
    ├── scrapers/
    │   ├── serpApiScraper.js       # Google Shopping via SerpAPI
    │   └── index.js
    ├── lib/
    │   └── supabase.js             # Supabase client
    ├── routes/
    │   └── search.js
    └── server.js
```

---

## Features

### Smart Deal Analysis
- **Deal Badges** — automatically tags each result as 💰 Cheapest, ⭐ Top Rated, or 🏆 Best Value
- **Price Insights** — average, median, and spread across results
- **Savings Calculator** — shows how much you save vs. the most expensive option
- **Suspicious Deal Detection** — flags results with prices that seem too good to be true
- **Smart Summary** — one-line recommendation based on the result set
- **Price Drop Prediction** — predicts likelihood of a future price drop
- **Buyer Profiles** — filter results by *Cheapest*, *Best Quality*, or *Best Balance* to highlight the winner for your priority

### Search & Data
- Pulls up to 15 results per search from Google Shopping, localised to India (`gl=in`, `location=India`)
- Results include platform name, title, price (INR), rating, review count, image, and product URL
- Popular query suggestions shown on the homepage

### Caching
- Results cached in **Supabase** (`search_cache` table) for **6 hours** using an `expires_at` column
- Cache hit/miss status shown in the UI
- Price history endpoint reconstructs per-platform price trends from all cached scrapes

---

## Local Setup

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier is fine)
- A [SerpAPI](https://serpapi.com) account — free plan gives 100 searches/month

### Supabase Table

Create a `search_cache` table in your Supabase project with the following schema:

```sql
create table search_cache (
  id          uuid primary key default gen_random_uuid(),
  query       text not null,
  results     jsonb,
  errors      jsonb,
  scraped_at  timestamptz default now(),
  expires_at  timestamptz
);
```

### 1. Clone & install

```bash
git clone https://github.com/Soham-Satpute/pricecompare.git
cd pricecompare

# Install server deps
cd server && npm install

# Install client deps
cd ../client && npm install
```

### 2. Configure environment variables

**Server** — copy `server/.env.example` to `server/.env` and fill in:

```env
PORT=5000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SERPAPI_KEY=your_serpapi_key
```

**Client** — copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000
```

### 3. Run locally

```bash
# Terminal 1 — API server
cd server && npm run dev

# Terminal 2 — React dev server
cd client && npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## API Endpoints

### `GET /api/search?q=<query>`

Search for products. Returns cached results if a fresh entry exists (< 6 hours old), otherwise runs a live SerpAPI query.

**Response:**
```json
{
  "query": "iphone 16",
  "cached": false,
  "scrapedAt": "2025-03-25T09:00:00.000Z",
  "results": [
    {
      "platform": "Flipkart",
      "title": "Apple iPhone 16 (128 GB) - Black",
      "price": 79990,
      "rating": 4.6,
      "reviewCount": 5821,
      "url": "https://www.flipkart.com/...",
      "imageUrl": "https://..."
    }
  ],
  "errors": []
}
```

### `GET /api/history?q=<query>`

Returns all historical price entries for a query, grouped by platform — used to power the price history chart.

### `GET /health`

Health check endpoint.

---

## Deployment

### Deploy to Render (server)

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → New Web Service → connect your repo
3. Set **Root Directory** to `server`
4. Set **Build Command**: `npm install`
5. Set **Start Command**: `node server.js`
6. Add environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SERPAPI_KEY`
7. Note your Render URL (e.g. `https://pricecompare-api.onrender.com`)

### Deploy to Vercel (client)

1. Go to [vercel.com](https://vercel.com) → New Project → import your repo
2. Set **Root Directory** to `client`
3. Set **Framework Preset** to Vite
4. Add environment variable:
   - `VITE_API_URL` = your Render URL
5. Deploy

---

## Notes

- **Data source**: SerpAPI's `google_shopping` engine returns results from Amazon.in, Flipkart, Reliance Digital, Croma, Snapdeal, and other Indian retailers automatically — no per-scraper maintenance required.
- **Pricing**: Prices are sourced in INR directly from SerpAPI's `extracted_price` field; no currency conversion is needed.
- **Caching**: The 6-hour TTL is enforced via an `expires_at` column in Supabase. Supabase does not auto-delete expired rows — you can set up a scheduled function or pg_cron job to prune old entries if storage becomes a concern.
- **SerpAPI limits**: The free plan allows 100 searches/month. Cache hits do not consume API credits.
- **Rate limiting**: Consider adding `express-rate-limit` before going to production.
