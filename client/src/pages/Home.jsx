import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import SearchBar    from "../components/SearchBar";
import ProductCard  from "../components/ProductCard";
import SkeletonCard from "../components/SkeletonCard";
import ComparisonTable from "../components/ComparisonTable";
import {
  computeBadges,
  computePriceInsights,
  computeSavings,
  computeSuspiciousDeals,
  computeSmartSummary,
  computePriceDropPrediction,
  computeProfileWinner,
  computeDealScores,
} from "../utils/valueScore";
import { searchProducts } from "../utils/api";

const POPULAR = ["iPhone 16", "Samsung Galaxy S24", "Sony WH-1000XM5", "MacBook Air M3", "OnePlus 12", "iPad Pro"];

const PROFILES = [
  { id: "cheapest", label: "💰 Cheapest",     desc: "Lowest price" },
  { id: "quality",  label: "⭐ Best Quality",  desc: "Highest rated" },
  { id: "balanced", label: "⚖️ Best Balance",  desc: "Price + rating" },
];

export default function Home() {
  const [loading, setLoading]   = useState(false);
  const [results, setResults]   = useState(null);
  const [errors,  setErrors]    = useState([]);
  const [query,   setQuery]     = useState("");
  const [cached,  setCached]    = useState(false);
  const [error,   setError]     = useState(null);
  const [profile, setProfile]   = useState(null); // buyer profile
  const [filterPlatform, setFilterPlatform] = useState("All");
  const [sortBy,         setSortBy]         = useState("default");
  const [maxPrice,       setMaxPrice]       = useState(null);
  const navigate = useNavigate();

  async function handleSearch(q) {
    setLoading(true);
    setError(null);
    setResults(null);
    setQuery(q);
    setProfile(null);
    setFilterPlatform("All");
    setSortBy("default");
    setMaxPrice(null);
    try {
      const data = await searchProducts(q);
      setResults(data.results || []);
      setErrors(data.errors   || []);
      setCached(data.cached   || false);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const badges         = results ? computeBadges(results)              : {};
  const insights       = results ? computePriceInsights(results)       : null;
  const savingsInfo    = results ? computeSavings(results)             : null;
  const suspiciousKeys = results ? computeSuspiciousDeals(results)     : new Set();
  const smartSummary   = results ? computeSmartSummary(results)        : null;
  const dropPrediction = results ? computePriceDropPrediction(results) : null;
  const profileWinner  = results && profile ? computeProfileWinner(results, profile) : null;

  const platforms = results
    ? ["All", ...new Set(results.map((r) => r.platform))]
    : ["All"];

  const priceMax = results && results.some((r) => r.price)
    ? Math.max(...results.filter((r) => r.price).map((r) => r.price))
    : 100000;

  const displayResults = useMemo(() => {
    if (!results) return [];
    let out = [...results];
    if (filterPlatform !== "All")
      out = out.filter((r) => r.platform === filterPlatform);
    if (maxPrice !== null)
      out = out.filter((r) => r.price == null || r.price <= maxPrice);
    if (sortBy === "price_asc")  out.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sortBy === "price_desc") out.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    if (sortBy === "rating")     out.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sortBy === "deal_score") {
      const scores = computeDealScores(results);
      out.sort((a, b) => {
        const ka = a._id || a.url;
        const kb = b._id || b.url;
        return (scores[kb]?.score ?? 0) - (scores[ka]?.score ?? 0);
      });
    }
    return out;
  }, [results, filterPlatform, maxPrice, sortBy]);

  return (
    <div style={styles.page}>

      {/* ── Hero ── */}
      <div style={styles.hero}>
        <div style={styles.heroGlow} />
        <div style={styles.heroInner}>
          <div style={styles.eyebrow}>
            <span style={styles.eyebrowPulse} />
            Real-time smart deal analyzer
          </div>
          <h1 style={styles.heroTitle}>
            Compare prices.<br />
            <span style={styles.heroMuted}>Buy smarter.</span>
          </h1>
          <p style={styles.heroSub}>
            Search across Amazon, Flipkart, Reliance Digital & more — with AI-powered deal scoring.
          </p>
          <div style={styles.searchWrap}>
            <SearchBar onSearch={handleSearch} loading={loading} />
          </div>
          <div style={styles.platformRow}>
            {["Amazon.in", "Flipkart", "Reliance Digital", "Snapdeal", "Shopclues", "Croma"].map(p => (
              <span key={p} style={styles.platformPill}>{p}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main content ── */}
      <div style={styles.container}>

        {/* Loading */}
        {loading && (
          <>
            <div style={styles.statusBar}>
              <span style={styles.pulseIndicator} />
              <span style={styles.statusText}>Scanning platforms…</span>
            </div>
            <div style={styles.grid}>
              {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </>
        )}

        {/* Error */}
        {error && !loading && (
          <div style={styles.errorBox}>❌ {error}</div>
        )}

        {/* Partial errors */}
        {!loading && errors.length > 0 && (
          <div style={styles.warnBox}>
            ⚠️ {errors.map(e => e.platform).join(", ")} unavailable — showing partial results.
          </div>
        )}

        {/* Results */}
        {!loading && results !== null && (
          results.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyIcon}>🔎</p>
              <p style={styles.emptyTitle}>No results found</p>
              <p style={styles.emptySub}>Try a different search term or check your spelling.</p>
            </div>
          ) : (
            <>
              {/* Results bar */}
              <div style={styles.resultsBar}>
                <p style={styles.resultCount}>
                  <strong style={styles.resultNum}>{results.length}</strong>{" "}
                  results for <span style={styles.resultQuery}>"{query}"</span>
                </p>
                {cached && <span style={styles.cachedTag}>⚡ Cached</span>}
              </div>

              {/* Smart Summary */}
              {smartSummary && (
                <div style={styles.smartSummary}>
                  <span style={styles.smartSummaryIcon}>🧠</span>
                  <span style={styles.smartSummaryText}>{smartSummary}</span>
                </div>
              )}

              {/* Price Insight + Drop Prediction row */}
              <div style={styles.insightRow}>
                {insights && (
                  <div style={styles.insightPanel}>
                    <div style={styles.insightItem}>
                      <span style={styles.insightLabel}>Lowest</span>
                      <span style={styles.insightValue}>₹{insights.min.toLocaleString("en-IN")}</span>
                      {insights.cheapestPlatform && <span style={styles.insightPlatform}>{insights.cheapestPlatform}</span>}
                    </div>
                    <div style={styles.insightDivider} />
                    <div style={styles.insightItem}>
                      <span style={styles.insightLabel}>Average</span>
                      <span style={styles.insightValueMid}>₹{insights.avg.toLocaleString("en-IN")}</span>
                    </div>
                    <div style={styles.insightDivider} />
                    <div style={styles.insightItem}>
                      <span style={styles.insightLabel}>Highest</span>
                      <span style={styles.insightValueHigh}>₹{insights.max.toLocaleString("en-IN")}</span>
                      {insights.expensivePlatform && <span style={styles.insightPlatform}>{insights.expensivePlatform}</span>}
                    </div>
                    {savingsInfo && (
                      <>
                        <div style={styles.insightDivider} />
                        <div style={styles.insightItem}>
                          <span style={styles.insightLabel}>Max Savings</span>
                          <span style={styles.insightSavings}>
                            ₹{savingsInfo.savings.toLocaleString("en-IN")}
                            <em style={styles.insightPct}> ({savingsInfo.pct}% off)</em>
                          </span>
                          <span style={styles.insightPlatform}>{insights.rangeText}</span>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Price Drop Predictor */}
                {dropPrediction && (
                  <div style={{ ...styles.dropCard, borderColor: `rgba(${dropPrediction.color.slice(1).match(/../g).map(h=>parseInt(h,16)).join(",")},0.3)` }}>
                    <div style={styles.dropIcon}>{dropPrediction.icon}</div>
                    <div>
                      <div style={{ ...styles.dropVerdict, color: dropPrediction.color }}>
                        {dropPrediction.verdict === "buy"      ? "Buy Now"         :
                         dropPrediction.verdict === "wait"     ? "Consider Waiting" :
                                                                  "Compare Carefully"}
                      </div>
                      <div style={styles.dropMessage}>{dropPrediction.message}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Buyer Profile Selector */}
              <div style={styles.profileSection}>
                <span style={styles.profileLabel}>I want the</span>
                <div style={styles.profileToggle}>
                  {PROFILES.map(p => (
                    <button
                      key={p.id}
                      style={{
                        ...styles.profileBtn,
                        ...(profile === p.id ? styles.profileBtnActive : {}),
                      }}
                      onClick={() => setProfile(profile === p.id ? null : p.id)}
                    >
                      <span>{p.label}</span>
                      <span style={styles.profileBtnDesc}>{p.desc}</span>
                    </button>
                  ))}
                </div>
                {profile && profileWinner && (
                  <span style={styles.profileWinnerNote}>
                    👆 Highlighted below
                  </span>
                )}
              </div>

              {/* Filter & Sort bar */}
              <div style={styles.filterBar}>
                <div style={styles.filterGroup}>
                  {platforms.map((p) => (
                    <button
                      key={p}
                      style={{
                        ...styles.filterPill,
                        ...(filterPlatform === p ? styles.filterPillActive : {}),
                      }}
                      onClick={() => setFilterPlatform(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  style={styles.sortSelect}
                >
                  <option value="default">Sort: Default</option>
                  <option value="price_asc">Price: Low → High</option>
                  <option value="price_desc">Price: High → Low</option>
                  <option value="rating">Rating</option>
                  <option value="deal_score">Deal Score</option>
                </select>

                <div style={styles.sliderWrap}>
                  <span style={styles.sliderLabel}>
                    Max: {maxPrice === null ? "Any" : `₹${maxPrice.toLocaleString("en-IN")}`}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={priceMax}
                    step={Math.max(500, Math.round(priceMax / 100))}
                    value={maxPrice ?? priceMax}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setMaxPrice(v >= priceMax ? null : v);
                    }}
                    style={styles.slider}
                  />
                </div>
              </div>

              {/* Active filter feedback */}
              {displayResults.length !== results.length && (
                <p style={styles.filterNote}>
                  Showing {displayResults.length} of {results.length} results
                  <button
                    style={styles.clearFilters}
                    onClick={() => { setFilterPlatform("All"); setSortBy("default"); setMaxPrice(null); }}
                  >
                    Clear filters
                  </button>
                </p>
              )}

              {/* Product Grid */}
              <div style={styles.grid}>
                {displayResults.map((product, i) => {
                  const key      = product._id || product.url;
                  const isWinner = profileWinner && key === profileWinner;
                  return (
                    <div
                      key={i}
                      onClick={() => navigate(`/product/${encodeURIComponent(query)}/${i}`, { state: { product, results, query } })}
                      style={{
                        cursor: "pointer",
                        ...(isWinner ? styles.winnerGlow : {}),
                        ...(profile && !isWinner ? styles.dimmed : {}),
                      }}
                    >
                      <ProductCard
                        product={product}
                        badge={badges[key]}
                        index={i}
                        suspicious={suspiciousKeys.has(key)}
                        allResults={results}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Comparison Table */}
              {results.length > 1 && (
                <div style={styles.section}>
                  <div style={styles.sectionHeader}>
                    <h2 style={styles.sectionTitle}>Price Comparison</h2>
                    <p style={styles.sectionSub}>Side-by-side across all platforms</p>
                  </div>
                  <ComparisonTable results={results} query={query} />
                </div>
              )}
            </>
          )
        )}

        {/* Pre-search empty state */}
        {!loading && results === null && !error && (
          <div style={styles.emptyHero}>
            <p style={styles.suggestLabel}>Popular right now</p>
            <div style={styles.suggestGrid}>
              {POPULAR.map(s => (
                <button key={s} style={styles.suggestCard} onClick={() => handleSearch(s)}
                  onMouseEnter={e => { e.currentTarget.style.background = "#1a1a1f"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.14)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#141417"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                >
                  <span style={styles.suggestIcon}>🔍</span>
                  <span style={styles.suggestText}>{s}</span>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#0c0c0e" },

  hero: {
    position: "relative",
    overflow: "hidden",
    padding: "100px 24px 88px",
    textAlign: "center",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },
  heroGlow: {
    position: "absolute", top: "-120px", left: "50%",
    transform: "translateX(-50%)",
    width: "700px", height: "400px",
    background: "radial-gradient(ellipse, rgba(255,255,255,0.04) 0%, transparent 70%)",
    pointerEvents: "none",
  },
  heroInner: { position: "relative", zIndex: 1, maxWidth: "680px", margin: "0 auto" },
  eyebrow: {
    display: "inline-flex", alignItems: "center", gap: "8px",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "#a0a0b0",
    fontSize: "12px", fontWeight: 500, letterSpacing: "0.04em",
    padding: "6px 16px", borderRadius: "100px", marginBottom: "32px",
  },
  eyebrowPulse: {
    display: "inline-block", width: "6px", height: "6px", borderRadius: "50%",
    background: "#4ade80", boxShadow: "0 0 8px rgba(74,222,128,0.8)",
  },
  heroTitle: {
    fontSize: "clamp(38px, 6vw, 68px)", fontWeight: 800, color: "#ffffff",
    lineHeight: 1.08, marginBottom: "20px", letterSpacing: "-0.04em",
  },
  heroMuted: { color: "rgba(255,255,255,0.28)" },
  heroSub: { fontSize: "16px", color: "#606078", marginBottom: "40px", lineHeight: 1.6 },
  searchWrap: { marginBottom: "32px" },
  platformRow: { display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center" },
  platformPill: {
    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)",
    color: "#505068", fontSize: "11px", fontWeight: 500, padding: "4px 12px", borderRadius: "100px",
  },

  container: { maxWidth: "1280px", margin: "0 auto", padding: "48px 24px 96px" },

  statusBar: { display: "flex", alignItems: "center", gap: "10px", marginBottom: "28px" },
  pulseIndicator: {
    display: "inline-block", width: "8px", height: "8px", borderRadius: "50%",
    background: "#4ade80", boxShadow: "0 0 10px rgba(74,222,128,0.6)",
  },
  statusText: { fontSize: "13px", color: "#606078" },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
    gap: "14px",
  },

  resultsBar: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    marginBottom: "24px", flexWrap: "wrap", gap: "8px",
  },
  resultCount:  { fontSize: "14px", color: "#606078" },
  resultNum:    { color: "#ffffff", fontWeight: 700, fontSize: "18px" },
  resultQuery:  { color: "#a0a0b0", fontStyle: "italic" },
  cachedTag: {
    background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.2)",
    color: "#4ade80", fontSize: "11px", fontWeight: 600, padding: "4px 12px", borderRadius: "100px",
  },

  errorBox: {
    background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)",
    color: "#f87171", borderRadius: "12px", padding: "16px 20px", marginBottom: "24px", fontSize: "14px",
  },
  warnBox: {
    background: "rgba(251,146,60,0.08)", border: "1px solid rgba(251,146,60,0.2)",
    color: "#fb923c", borderRadius: "12px", padding: "12px 20px", marginBottom: "20px", fontSize: "13px",
  },

  emptyState: { textAlign: "center", padding: "80px 20px" },
  emptyIcon:  { fontSize: "44px", marginBottom: "16px" },
  emptyTitle: { fontSize: "20px", fontWeight: 700, color: "#ffffff", marginBottom: "8px" },
  emptySub:   { fontSize: "14px", color: "#505068" },

  smartSummary: {
    display: "flex", alignItems: "flex-start", gap: "12px",
    background: "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)",
    border: "1px solid rgba(255,255,255,0.10)", borderRadius: "14px",
    padding: "16px 20px", marginBottom: "20px",
  },
  smartSummaryIcon: { fontSize: "20px", flexShrink: 0, marginTop: "1px" },
  smartSummaryText: { fontSize: "14px", color: "#d0d0e8", fontWeight: 500, lineHeight: 1.55 },

  /* Insight row — panels side by side */
  insightRow: {
    display: "flex", gap: "14px", marginBottom: "24px", flexWrap: "wrap",
  },
  insightPanel: {
    flex: 2, minWidth: "280px",
    display: "flex", alignItems: "stretch",
    background: "#141417", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "14px", padding: "18px 24px", flexWrap: "wrap", rowGap: "16px",
  },
  insightItem: { display: "flex", flexDirection: "column", gap: "3px", flex: 1, minWidth: "100px" },
  insightLabel: {
    fontSize: "10px", fontWeight: 700, color: "#505068",
    textTransform: "uppercase", letterSpacing: "0.08em",
  },
  insightValue:    { fontSize: "17px", fontWeight: 700, color: "#4ade80",  letterSpacing: "-0.02em" },
  insightValueMid: { fontSize: "17px", fontWeight: 700, color: "#ffffff",  letterSpacing: "-0.02em" },
  insightValueHigh:{ fontSize: "17px", fontWeight: 700, color: "#f87171",  letterSpacing: "-0.02em" },
  insightSavings:  { fontSize: "15px", fontWeight: 700, color: "#fbbf24",  letterSpacing: "-0.01em" },
  insightPct:      { fontSize: "11px", fontStyle: "normal", fontWeight: 500, color: "#fbbf24", opacity: 0.7 },
  insightPlatform: { fontSize: "11px", color: "#505068", fontWeight: 400 },
  insightDivider:  { width: "1px", background: "rgba(255,255,255,0.07)", margin: "0 16px", alignSelf: "stretch", flexShrink: 0 },

  /* Price Drop Predictor card */
  dropCard: {
    flex: 1, minWidth: "220px",
    display: "flex", gap: "14px", alignItems: "flex-start",
    background: "#141417", border: "1px solid",
    borderRadius: "14px", padding: "20px",
  },
  dropIcon:    { fontSize: "24px", flexShrink: 0, marginTop: "2px" },
  dropVerdict: { fontSize: "14px", fontWeight: 700, marginBottom: "6px" },
  dropMessage: { fontSize: "12px", color: "#808090", lineHeight: 1.5 },

  /* Buyer Profile */
  profileSection: {
    display: "flex", alignItems: "center", gap: "14px",
    marginBottom: "24px", flexWrap: "wrap",
  },
  profileLabel: { fontSize: "13px", color: "#505068", fontWeight: 500, whiteSpace: "nowrap" },
  profileToggle: { display: "flex", gap: "8px", flexWrap: "wrap" },
  profileBtn: {
    display: "flex", flexDirection: "column", alignItems: "flex-start",
    background: "#141417", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "10px", padding: "8px 16px",
    cursor: "pointer", transition: "all 0.15s",
    color: "#a0a0b0", fontSize: "13px", fontWeight: 600,
  },
  profileBtnActive: {
    background: "rgba(255,255,255,0.07)",
    border: "1px solid rgba(255,255,255,0.22)",
    color: "#ffffff",
    boxShadow: "0 0 0 1px rgba(255,255,255,0.1)",
  },
  profileBtnDesc: { fontSize: "10px", color: "#505068", fontWeight: 400, marginTop: "2px" },
  profileWinnerNote: { fontSize: "12px", color: "#4ade80", fontWeight: 500 },

  /* Winner / dimmed states */
  winnerGlow: {
    borderRadius: "16px",
    boxShadow: "0 0 0 2px rgba(74,222,128,0.5), 0 0 24px rgba(74,222,128,0.15)",
    transition: "box-shadow 0.3s",
  },
  dimmed: { opacity: 0.4, transition: "opacity 0.2s" },

  section:       { marginTop: "56px" },
  sectionHeader: { marginBottom: "20px" },
  sectionTitle:  { fontSize: "18px", fontWeight: 700, color: "#ffffff", marginBottom: "4px" },
  sectionSub:    { fontSize: "13px", color: "#505068" },

  emptyHero: { paddingTop: "8px" },
  suggestLabel: {
    fontSize: "11px", color: "#505068", letterSpacing: "0.08em",
    textTransform: "uppercase", marginBottom: "16px",
  },
  suggestGrid: {
    display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: "10px",
  },
  suggestCard: {
    display: "flex", alignItems: "center", gap: "10px",
    background: "#141417", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "12px", padding: "14px 16px",
    cursor: "pointer", transition: "background 0.15s, border-color 0.15s", textAlign: "left",
  },
  suggestIcon: { fontSize: "14px", opacity: 0.4 },
  suggestText: { fontSize: "13px", color: "#a0a0b0", fontWeight: 500 },

  /* Filter & Sort bar */
  filterBar: {
    display: "flex", alignItems: "center", gap: "12px",
    flexWrap: "wrap", marginBottom: "16px",
    padding: "14px 18px",
    background: "#141417", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "14px",
  },
  filterGroup:     { display: "flex", gap: "6px", flexWrap: "wrap", flex: 1 },
  filterPill: {
    background: "transparent", border: "1px solid rgba(255,255,255,0.1)",
    color: "#808090", fontSize: "12px", fontWeight: 500,
    padding: "5px 14px", borderRadius: "100px", cursor: "pointer",
    transition: "all 0.15s",
  },
  filterPillActive: {
    background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.4)",
    color: "#4ade80",
  },
  sortSelect: {
    background: "#0c0c0e", border: "1px solid rgba(255,255,255,0.1)",
    color: "#a0a0b0", fontSize: "12px", padding: "6px 12px",
    borderRadius: "8px", cursor: "pointer", outline: "none",
  },
  sliderWrap:  { display: "flex", alignItems: "center", gap: "10px", minWidth: "200px" },
  sliderLabel: { fontSize: "12px", color: "#505068", whiteSpace: "nowrap", minWidth: "80px" },
  slider:      { flex: 1, accentColor: "#4ade80", cursor: "pointer" },
  filterNote: {
    fontSize: "12px", color: "#505068", marginBottom: "16px",
    display: "flex", alignItems: "center", gap: "12px",
  },
  clearFilters: {
    background: "none", border: "none", color: "#4ade80",
    fontSize: "12px", cursor: "pointer", textDecoration: "underline", padding: 0,
  },
};
