/**
 * Given an array of normalized product results,
 * returns a map of product _id (or index) → badge label.
 */
export function computeBadges(results) {
  const badges = {};
  if (!results || results.length === 0) return badges;

  const withPrice = results.filter((r) => r.price !== null && r.price > 0);
  const withRating = results.filter(
    (r) => r.rating !== null && (r.reviewCount === null || r.reviewCount >= 5)
  );

  if (withPrice.length > 0) {
    const cheapest = withPrice.reduce((a, b) => (a.price < b.price ? a : b));
    badges[cheapest._id || cheapest.url] = "💰 Cheapest";
  }

  if (withRating.length > 0) {
    const topRated = withRating.reduce((a, b) => (a.rating > b.rating ? a : b));
    const key = topRated._id || topRated.url;
    if (!badges[key]) badges[key] = "⭐ Top Rated";
  }

  const withBoth = results.filter((r) => r.price !== null && r.price > 0 && r.rating !== null);
  if (withBoth.length > 0) {
    const bestValue = withBoth.reduce((a, b) => {
      const scoreA = a.rating / (a.price / 1000);
      const scoreB = b.rating / (b.price / 1000);
      return scoreA > scoreB ? a : b;
    });
    const key = bestValue._id || bestValue.url;
    if (!badges[key]) badges[key] = "🏆 Best Value";
  }

  return badges;
}

/**
 * Feature: Deal Score (0–100)
 * Combines price rank, rating, and review count into a single score.
 * Returns a map of product key → { score, breakdown }
 */
export function computeDealScores(results) {
  if (!results || results.length === 0) return {};

  const withPrice = results.filter((r) => r.price !== null && r.price > 0);
  if (withPrice.length === 0) return {};

  const prices = withPrice.map((r) => r.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;

  const ratings = results.filter((r) => r.rating != null).map((r) => r.rating);
  const maxRating = ratings.length > 0 ? Math.max(...ratings) : 5;

  const reviews = results.filter((r) => r.reviewCount != null).map((r) => r.reviewCount);
  const maxReviews = reviews.length > 0 ? Math.max(...reviews) : 1;

  const scores = {};
  results.forEach((r) => {
    const key = r._id || r.url;
    if (!key) return;

    // Price score: 0–50 pts (cheaper = higher)
    let priceScore = 0;
    if (r.price != null && r.price > 0) {
      priceScore = ((maxPrice - r.price) / priceRange) * 50;
    }

    // Rating score: 0–35 pts
    let ratingScore = 0;
    if (r.rating != null) {
      ratingScore = (r.rating / maxRating) * 35;
    }

    // Review score: 0–15 pts (log scale so 10k reviews isn't 100x better than 1k)
    let reviewScore = 0;
    if (r.reviewCount != null && r.reviewCount > 0) {
      reviewScore = (Math.log(r.reviewCount + 1) / Math.log(maxReviews + 1)) * 15;
    }

    const total = Math.round(priceScore + ratingScore + reviewScore);
    scores[key] = {
      score: Math.min(100, Math.max(0, total)),
      priceScore: Math.round(priceScore),
      ratingScore: Math.round(ratingScore),
      reviewScore: Math.round(reviewScore),
    };
  });

  return scores;
}

/**
 * Feature: Price Drop Predictor
 * Based on price spread across platforms, predicts if it's worth waiting.
 */
export function computePriceDropPrediction(results) {
  if (!results || results.length === 0) return null;

  const withPrice = results.filter((r) => r.price !== null && r.price > 0);
  if (withPrice.length < 2) return null;

  const prices = withPrice.map((r) => r.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
  const spreadPct = Math.round(((max - min) / avg) * 100);

  if (spreadPct >= 20) {
    return {
      verdict: "wait",
      spreadPct,
      message: `Prices vary by ${spreadPct}% across platforms — a lower deal likely exists or is coming soon.`,
      color: "#fb923c",
      icon: "⏳",
    };
  } else if (spreadPct >= 8) {
    return {
      verdict: "consider",
      spreadPct,
      message: `Prices vary by ${spreadPct}% — moderate spread, compare carefully before buying.`,
      color: "#fbbf24",
      icon: "🤔",
    };
  } else {
    return {
      verdict: "buy",
      spreadPct,
      message: `Prices are stable across platforms (only ${spreadPct}% spread) — safe to buy now.`,
      color: "#4ade80",
      icon: "✅",
    };
  }
}

/**
 * Feature: Price Insights
 */
export function computePriceInsights(results) {
  if (!results || results.length === 0) return null;

  const withPrice = results.filter((r) => r.price !== null && r.price > 0);
  if (withPrice.length < 2) return null;

  const prices = withPrice.map((r) => r.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);

  const cheapestProduct  = withPrice.find((r) => r.price === min);
  const expensiveProduct = withPrice.find((r) => r.price === max);

  return {
    min, max, avg,
    spread: max - min,
    cheapestPlatform:  cheapestProduct?.platform  || null,
    expensivePlatform: expensiveProduct?.platform || null,
    rangeText: `Most sellers price this between ${formatPrice(min)} – ${formatPrice(max)}`,
  };
}

/**
 * Feature: Suspicious Deal Warning
 */
export function computeSuspiciousDeals(results) {
  if (!results || results.length === 0) return new Set();

  const withPrice = results.filter((r) => r.price !== null && r.price > 0);
  if (withPrice.length < 3) return new Set();

  const avg = withPrice.reduce((sum, r) => sum + r.price, 0) / withPrice.length;
  const threshold = avg * 0.65;

  const suspiciousKeys = new Set();
  withPrice.forEach((r) => {
    if (r.price < threshold) suspiciousKeys.add(r._id || r.url);
  });
  return suspiciousKeys;
}

/**
 * Feature: Savings Highlight
 */
export function computeSavings(results) {
  if (!results || results.length === 0) return null;

  const withPrice = results.filter((r) => r.price !== null && r.price > 0);
  if (withPrice.length < 2) return null;

  const min = Math.min(...withPrice.map((r) => r.price));
  const max = Math.max(...withPrice.map((r) => r.price));
  const savings = max - min;
  if (savings === 0) return null;

  const pct = Math.round((savings / max) * 100);
  return { savings, pct, min, max };
}

/**
 * Feature: Smart One-line Summary
 */
export function computeSmartSummary(results) {
  if (!results || results.length === 0) return null;

  const withPrice  = results.filter((r) => r.price !== null && r.price > 0);
  const withRating = results.filter((r) => r.rating !== null);
  if (withPrice.length === 0) return null;

  const cheapest = withPrice.reduce((a, b) => (a.price < b.price ? a : b));
  const priciest = withPrice.reduce((a, b) => (a.price > b.price ? a : b));
  let topRated = null;
  if (withRating.length > 0) {
    topRated = withRating.reduce((a, b) => (a.rating > b.rating ? a : b));
  }

  const cheapP  = cheapest.platform;
  const ratedP  = topRated?.platform;
  const savings = priciest.price - cheapest.price;

  if (topRated && cheapP === ratedP) {
    return `🏆 ${cheapP} wins on both price and rating — clear best pick.`;
  }
  if (topRated && cheapP !== ratedP) {
    const savingsStr = savings > 0 ? ` and saves you ${formatPrice(savings)}` : "";
    return `💡 ${cheapP} is cheapest${savingsStr}, but ${ratedP} has better ratings (★${topRated.rating.toFixed(1)}).`;
  }
  if (savings > 0) {
    return `💰 ${cheapP} offers the lowest price, saving you ${formatPrice(savings)} vs the most expensive option.`;
  }
  return `ℹ️ Prices are similar across platforms — check ratings and seller reputation before buying.`;
}

/**
 * Feature: Buyer Profile Winner
 * Given a profile ("cheapest" | "quality" | "balanced"), returns the best product key.
 */
export function computeProfileWinner(results, profile) {
  if (!results || results.length === 0) return null;

  const withPrice  = results.filter((r) => r.price !== null && r.price > 0);
  const withRating = results.filter((r) => r.rating !== null);
  const withBoth   = results.filter((r) => r.price != null && r.price > 0 && r.rating != null);

  if (profile === "cheapest") {
    if (withPrice.length === 0) return null;
    const winner = withPrice.reduce((a, b) => (a.price < b.price ? a : b));
    return winner._id || winner.url;
  }

  if (profile === "quality") {
    if (withRating.length === 0) return null;
    const winner = withRating.reduce((a, b) => (a.rating > b.rating ? a : b));
    return winner._id || winner.url;
  }

  if (profile === "balanced") {
    if (withBoth.length === 0) {
      if (withPrice.length > 0) {
        const winner = withPrice.reduce((a, b) => (a.price < b.price ? a : b));
        return winner._id || winner.url;
      }
      return null;
    }
    const prices  = withBoth.map((r) => r.price);
    const ratings = withBoth.map((r) => r.rating);
    const minP = Math.min(...prices), maxP = Math.max(...prices);
    const minR = Math.min(...ratings), maxR = Math.max(...ratings);
    const pRange = maxP - minP || 1;
    const rRange = maxR - minR || 0.1;

    const winner = withBoth.reduce((best, r) => {
      // 50% price (inverted), 50% rating
      const priceNorm  = 1 - (r.price  - minP) / pRange;
      const ratingNorm = (r.rating - minR) / rRange;
      const score = priceNorm * 0.5 + ratingNorm * 0.5;

      const bestPriceNorm  = 1 - (best.price  - minP) / pRange;
      const bestRatingNorm = (best.rating - minR) / rRange;
      const bestScore = bestPriceNorm * 0.5 + bestRatingNorm * 0.5;

      return score > bestScore ? r : best;
    });
    return winner._id || winner.url;
  }

  return null;
}

/**
 * Feature: Seller Trust
 * Returns trust level for a platform: "trusted" | "known" | "unverified"
 */
const TRUSTED_SELLERS  = new Set(["Amazon", "Amazon.in", "Flipkart", "Croma", "Reliance Digital", "Apple"]);
const KNOWN_SELLERS    = new Set(["Snapdeal", "Shopclues", "bigbasket.com", "Cashify", "Tata CLiQ", "Myntra"]);

export function getSellerTrust(platform) {
  if (TRUSTED_SELLERS.has(platform)) return "trusted";
  if (KNOWN_SELLERS.has(platform))   return "known";
  return "unverified";
}

export const SELLER_TRUST_META = {
  trusted:    { label: "✅ Verified Seller",  color: "#4ade80", bg: "rgba(74,222,128,0.08)",  border: "rgba(74,222,128,0.2)"  },
  known:      { label: "🔵 Known Seller",     color: "#60a5fa", bg: "rgba(96,165,250,0.08)",  border: "rgba(96,165,250,0.2)"  },
  unverified: { label: "⚠️ Unverified",       color: "#a0a0b0", bg: "rgba(160,160,176,0.06)", border: "rgba(160,160,176,0.15)" },
};

/**
 * Feature: Export helpers
 * Build CSV string from results array.
 */
export function buildCSV(results, query) {
  const headers = ["Platform", "Title", "Price (₹)", "Rating", "Reviews", "URL"];
  const rows = results.map((r) => [
    r.platform || "",
    `"${(r.title || "").replace(/"/g, '""')}"`,
    r.price ?? "",
    r.rating ?? "",
    r.reviewCount ?? "",
    r.url || "",
  ]);
  const csvContent = [headers, ...rows].map((r) => r.join(",")).join("\n");
  return csvContent;
}

export function downloadCSV(results, query) {
  const csv  = buildCSV(results, query);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `pricecompare-${query.replace(/\s+/g, "-")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJSON(results, query) {
  const json = JSON.stringify(results, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `pricecompare-${query.replace(/\s+/g, "-")}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Format a price number as a readable INR string. */
export function formatPrice(price) {
  if (price === null || price === undefined) return "N/A";
  return `₹${price.toLocaleString("en-IN")}`;
}

/** Format a rating number to one decimal place. */
export function formatRating(rating) {
  if (rating === null || rating === undefined) return "N/A";
  return rating.toFixed(1);
}
