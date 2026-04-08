import { useState } from "react";
import { computeBadges, formatPrice, formatRating, downloadCSV, downloadJSON } from "../utils/valueScore";

const PLATFORM_COLORS = {
  "Reliance Digital": "#f87171",
  "Flipkart":         "#60a5fa",
  "Amazon":           "#fb923c",
  "Amazon.in":        "#fb923c",
  "Apple":            "#a0a0b0",
  "Snapdeal":         "#f87171",
  "Shopclues":        "#fbbf24",
  "Croma":            "#4ade80",
  "bigbasket.com":    "#4ade80",
  "Cashify":          "#a78bfa",
};

/**
 * Price Heatmap:
 * Returns a background color interpolated green→yellow→red
 * based on where this price sits in the min–max range.
 */
function heatmapColor(price, minPrice, maxPrice) {
  if (price == null || minPrice === maxPrice) return "transparent";
  const t = (price - minPrice) / (maxPrice - minPrice); // 0 = cheapest, 1 = priciest

  // green (#4ade80) → yellow (#fbbf24) → red (#f87171)
  let r, g, b;
  if (t < 0.5) {
    const tt = t * 2;
    r = Math.round(74  + (251 - 74)  * tt);
    g = Math.round(222 + (191 - 222) * tt);
    b = Math.round(128 + (36  - 128) * tt);
  } else {
    const tt = (t - 0.5) * 2;
    r = Math.round(251 + (248 - 251) * tt);
    g = Math.round(191 + (113 - 191) * tt);
    b = Math.round(36  + (113 - 36)  * tt);
  }
  return `rgba(${r},${g},${b},0.13)`;
}

function heatmapBorder(price, minPrice, maxPrice) {
  if (price == null || minPrice === maxPrice) return "transparent";
  const t = (price - minPrice) / (maxPrice - minPrice);
  let r, g, b;
  if (t < 0.5) {
    const tt = t * 2;
    r = Math.round(74  + (251 - 74)  * tt);
    g = Math.round(222 + (191 - 222) * tt);
    b = Math.round(128 + (36  - 128) * tt);
  } else {
    const tt = (t - 0.5) * 2;
    r = Math.round(251 + (248 - 251) * tt);
    g = Math.round(191 + (113 - 191) * tt);
    b = Math.round(36  + (113 - 36)  * tt);
  }
  return `rgba(${r},${g},${b},0.30)`;
}

export default function ComparisonTable({ results, query = "" }) {
  const [exportOpen, setExportOpen] = useState(false);

  if (!results || results.length === 0) return null;

  const platforms = [...new Set(results.map(r => r.platform))];
  const badges    = computeBadges(results);

  const byPlatform = {};
  platforms.forEach(p => {
    const items = results.filter(r => r.platform === p);
    byPlatform[p] = items.sort((a, b) => {
      if (a.price !== null && b.price !== null) return a.price - b.price;
      if (a.price !== null) return -1;
      return 1;
    })[0];
  });

  // Price range for heatmap
  const allPrices = platforms.map(p => byPlatform[p]?.price).filter(p => p != null && p > 0);
  const minPrice  = allPrices.length > 0 ? Math.min(...allPrices) : 0;
  const maxPrice  = allPrices.length > 0 ? Math.max(...allPrices) : 0;

  return (
    <div style={styles.wrap}>
      {/* Export toolbar */}
      <div style={styles.toolbar}>
        <span style={styles.heatmapLegend}>
          <span style={styles.legendDot} />
          Price heatmap: green = cheapest · red = priciest
        </span>
        <div style={{ position: "relative" }}>
          <button
            style={styles.exportBtn}
            onClick={() => setExportOpen(o => !o)}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.25)"; e.currentTarget.style.color = "#fff"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"; e.currentTarget.style.color = "#a0a0b0"; }}
          >
            ↓ Export
          </button>
          {exportOpen && (
            <div style={styles.exportDropdown}>
              <button style={styles.exportItem} onClick={() => { downloadCSV(results, query); setExportOpen(false); }}>
                📄 Download CSV
              </button>
              <button style={styles.exportItem} onClick={() => { downloadJSON(results, query); setExportOpen(false); }}>
                🗂 Download JSON
              </button>
            </div>
          )}
        </div>
      </div>

      <div style={styles.tableScroll}>
        <table style={styles.table}>
          <thead>
            <tr>
              <td style={styles.cornerCell} />
              {platforms.map(p => (
                <th key={p} style={styles.platformTh}>
                  <span style={{ ...styles.platformDot, background: PLATFORM_COLORS[p] || "#505068" }} />
                  <span style={{ ...styles.platformName, color: PLATFORM_COLORS[p] || "#a0a0b0" }}>{p}</span>
                </th>
              ))}
            </tr>

            <tr style={styles.titleRow}>
              <td style={styles.rowLabel}>Product</td>
              {platforms.map(p => (
                <td key={p} style={styles.td}>
                  <p style={styles.productTitle}>{byPlatform[p]?.title || "—"}</p>
                </td>
              ))}
            </tr>
          </thead>

          <tbody>
            {/* Price row — with heatmap */}
            <tr style={styles.dataRow}>
              <td style={styles.rowLabel}>Price</td>
              {platforms.map(p => {
                const product = byPlatform[p];
                const badge   = badges[product?._id || product?.url];
                const price   = product?.price;
                const bgColor = heatmapColor(price, minPrice, maxPrice);
                const bdColor = heatmapBorder(price, minPrice, maxPrice);
                return (
                  <td key={p} style={{ ...styles.td, background: bgColor, borderBottom: `2px solid ${bdColor}` }}>
                    <span style={styles.priceValue}>{formatPrice(price)}</span>
                    {badge && <div style={styles.bestBadge}>{badge}</div>}
                  </td>
                );
              })}
            </tr>

            {/* Rating row */}
            <tr style={styles.dataRow}>
              <td style={styles.rowLabel}>Rating</td>
              {platforms.map(p => (
                <td key={p} style={styles.td}>
                  {byPlatform[p]?.rating != null
                    ? <span style={styles.ratingVal}>★ {formatRating(byPlatform[p].rating)}</span>
                    : <span style={styles.na}>—</span>}
                </td>
              ))}
            </tr>

            {/* Reviews row */}
            <tr style={styles.dataRow}>
              <td style={styles.rowLabel}>Reviews</td>
              {platforms.map(p => (
                <td key={p} style={styles.td}>
                  {byPlatform[p]?.reviewCount != null
                    ? <span style={styles.value}>{byPlatform[p].reviewCount.toLocaleString()}</span>
                    : <span style={styles.na}>—</span>}
                </td>
              ))}
            </tr>

            {/* Buy row */}
            <tr style={styles.dataRow}>
              <td style={styles.rowLabel}>Buy</td>
              {platforms.map(p => {
                const product = byPlatform[p];
                return (
                  <td key={p} style={styles.td}>
                    {product?.url ? (
                      <a
                        href={product.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={styles.buyBtn}
                        onMouseEnter={e => { e.currentTarget.style.background = "#ffffff"; e.currentTarget.style.color = "#0c0c0e"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#ffffff"; }}
                      >
                        Buy →
                      </a>
                    ) : <span style={styles.na}>—</span>}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    borderRadius: "14px",
    border: "1px solid rgba(255,255,255,0.08)",
    overflow: "hidden",
    background: "#0c0c0e",
  },

  /* Export toolbar */
  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 20px",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    background: "#0f0f12",
    flexWrap: "wrap",
    gap: "10px",
  },
  heatmapLegend: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "11px",
    color: "#505068",
  },
  legendDot: {
    display: "inline-block",
    width: "60px",
    height: "6px",
    borderRadius: "3px",
    background: "linear-gradient(to right, #4ade80, #fbbf24, #f87171)",
  },
  exportBtn: {
    background: "transparent",
    border: "1px solid rgba(255,255,255,0.12)",
    color: "#a0a0b0",
    fontSize: "12px",
    fontWeight: 600,
    padding: "6px 14px",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "border-color 0.15s, color 0.15s",
  },
  exportDropdown: {
    position: "absolute",
    right: 0,
    top: "calc(100% + 6px)",
    background: "#1a1a1f",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "10px",
    overflow: "hidden",
    zIndex: 10,
    minWidth: "170px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
  },
  exportItem: {
    display: "block",
    width: "100%",
    background: "transparent",
    border: "none",
    color: "#c0c0d8",
    fontSize: "13px",
    fontWeight: 500,
    padding: "10px 16px",
    cursor: "pointer",
    textAlign: "left",
    transition: "background 0.12s",
  },

  tableScroll: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: "500px" },

  cornerCell: { padding: "20px 24px", width: "140px" },
  platformTh: {
    padding: "20px 16px 12px",
    textAlign: "center",
    minWidth: "160px",
    verticalAlign: "bottom",
  },
  platformDot: {
    display: "block",
    width: "6px", height: "6px",
    borderRadius: "50%",
    margin: "0 auto 6px",
  },
  platformName: {
    display: "block",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.05em",
    textTransform: "uppercase",
  },

  titleRow: {
    background: "#141417",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
  },
  dataRow: {
    borderTop: "1px solid rgba(255,255,255,0.05)",
    transition: "background 0.15s",
  },
  rowLabel: {
    padding: "16px 24px",
    fontSize: "11px",
    fontWeight: 600,
    color: "#505068",
    textTransform: "uppercase",
    letterSpacing: "0.07em",
    whiteSpace: "nowrap",
    background: "#0c0c0e",
  },
  td: {
    padding: "16px",
    textAlign: "center",
    verticalAlign: "middle",
    color: "#a0a0b0",
    fontSize: "14px",
    transition: "background 0.2s",
  },
  productTitle: {
    fontSize: "12px",
    color: "#c0c0d8",
    maxWidth: "180px",
    margin: "0 auto",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    lineHeight: 1.4,
  },
  priceValue: {
    display: "block",
    fontSize: "18px",
    fontWeight: 700,
    color: "#ffffff",
    letterSpacing: "-0.02em",
  },
  bestBadge: {
    display: "inline-block",
    marginTop: "6px",
    background: "rgba(74,222,128,0.12)",
    border: "1px solid rgba(74,222,128,0.25)",
    color: "#4ade80",
    fontSize: "10px",
    fontWeight: 700,
    padding: "3px 10px",
    borderRadius: "100px",
    letterSpacing: "0.04em",
    textTransform: "uppercase",
  },
  value: { display: "block", color: "#a0a0b0", fontSize: "14px" },
  ratingVal: { color: "#fbbf24", fontWeight: 600 },
  na: { color: "#303048" },
  buyBtn: {
    display: "inline-block",
    background: "transparent",
    color: "#ffffff",
    border: "1px solid rgba(255,255,255,0.2)",
    fontWeight: 600,
    fontSize: "12px",
    padding: "7px 20px",
    borderRadius: "8px",
    transition: "background 0.15s, color 0.15s",
    whiteSpace: "nowrap",
  },
};
