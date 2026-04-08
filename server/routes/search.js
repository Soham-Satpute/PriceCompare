const express = require("express");
const router = express.Router();
const supabase = require("../lib/supabase");
const runAllScrapers = require("../scrapers");

/**
 * GET /api/search?q=iphone+15
 *
 * 1. Check Supabase for a fresh cached result
 * 2. If found → return immediately
 * 3. If not → run scrapers, save to DB, return results
 */
router.get("/search", async (req, res) => {
  const query = (req.query.q || "").trim().toLowerCase();

  if (!query) {
    return res.status(400).json({ error: "Query parameter 'q' is required." });
  }

  try {
    // --- Cache check ---
    const { data: cached } = await supabase
      .from("search_cache")
      .select("*")
      .eq("query", query)
      .gt("expires_at", new Date().toISOString())
      .order("scraped_at", { ascending: false })
      .limit(1)
      .single();

    if (cached) {
      console.log(`📦 Cache hit for "${query}"`);
      return res.json({
        query,
        cached: true,
        scrapedAt: cached.scraped_at,
        results: cached.results,
        errors: cached.errors,
      });
    }

    // --- Live scrape ---
    console.log(`🔍 Scraping for "${query}"`);
    const { results, errors } = await runAllScrapers(query);

    if (results.length === 0 && errors.length > 0) {
      return res.status(502).json({
        error: "All scrapers failed",
        details: errors,
      });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 6 * 60 * 60 * 1000); // 6 hours

    const { data: inserted, error: insertError } = await supabase
      .from("search_cache")
      .insert({
        query,
        results,
        errors,
        scraped_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      })
      .select()
      .single();

    if (insertError) {
      console.error("Cache insert error:", insertError.message);
    }

    return res.json({
      query,
      cached: false,
      scrapedAt: inserted?.scraped_at || now.toISOString(),
      results,
      errors,
    });
  } catch (err) {
    console.error("Search error:", err);
    return res.status(500).json({ error: "Internal server error", details: err.message });
  }
});

/**
 * GET /api/history?q=iphone+15
 *
 * Returns all cached scrapes for a query (for price history chart).
 */
router.get("/history", async (req, res) => {
  const query = (req.query.q || "").trim().toLowerCase();

  if (!query) {
    return res.status(400).json({ error: "Query parameter 'q' is required." });
  }

  try {
    const { data: history, error } = await supabase
      .from("search_cache")
      .select("scraped_at, results")
      .eq("query", query)
      .order("scraped_at", { ascending: true });

    if (error) throw error;

    // Build per-platform price history
    const platformData = {};

    (history || []).forEach((entry) => {
      (entry.results || []).forEach((product) => {
        if (!product.price) return;
        const p = product.platform;
        if (!platformData[p]) platformData[p] = [];
        platformData[p].push({
          date: entry.scraped_at,
          price: product.price,
          title: product.title,
        });
      });
    });

    return res.json({ query, history: platformData });
  } catch (err) {
    console.error("History error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
