import { useLocation, useNavigate, useParams } from "react-router-dom";
import ComparisonTable from "../components/ComparisonTable";
import { formatPrice, formatRating } from "../utils/valueScore";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from "recharts";

const PLATFORM_COLORS = {
  Flipkart:           "#60a5fa",
  "Amazon.in":        "#fb923c",
  Amazon:             "#fb923c",
  "Reliance Digital": "#f87171",
  Croma:              "#4ade80",
  Snapdeal:           "#e40046",
  Shopclues:          "#f7a500",
  Cashify:            "#a78bfa",
};

function formatINR(v) {
  return `₹${Number(v).toLocaleString("en-IN")}`;
}

function CrossPlatformChart({ results, currentProduct }) {
  const withPrice = results.filter((r) => r.price != null && r.price > 0);
  if (withPrice.length < 2) return null;

  const data = withPrice.map((r) => ({
    name: r.platform,
    price: r.price,
    isCurrent: r.url === currentProduct?.url,
  }));

  return (
    <div style={styles.chartWrap}>
      <h2 style={styles.chartTitle}>Price Across Platforms</h2>
      <p style={styles.chartSub}>
        Comparing {data.length} listings for this search right now
      </p>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: "#808090" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 12, fill: "#808090" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            formatter={(value) => [formatINR(value), "Price"]}
            contentStyle={{
              background: "#1a1a1f",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "8px",
              fontSize: "13px",
              color: "#ffffff",
            }}
          />
          <Bar dataKey="price" radius={[6, 6, 0, 0]}>
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.isCurrent ? "#4ade80" : (PLATFORM_COLORS[entry.name] || "#505068")}
                opacity={entry.isCurrent ? 1 : 0.65}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p style={styles.chartLegend}>
        <span style={styles.legendDot} /> Currently viewing
      </p>
    </div>
  );
}

export default function ProductDetail() {
  const { query }  = useParams();
  const location   = useLocation();
  const navigate   = useNavigate();
  const { product, results } = location.state || {};

  if (!product) {
    return (
      <div style={styles.notFound}>
        <p>
          Product not found.{" "}
          <button onClick={() => navigate("/")} style={styles.backLink}>
            Go back
          </button>
        </p>
      </div>
    );
  }

  const platformColor = PLATFORM_COLORS[product.platform] || "#6b7280";

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <button onClick={() => navigate(-1)} style={styles.backBtn}>
          ← Back to results
        </button>

        {/* Product hero */}
        <div style={styles.hero}>
          {product.imageUrl && (
            <div style={styles.imageWrap}>
              <img
                src={product.imageUrl}
                alt={product.title}
                style={styles.image}
                onError={(e) => { e.target.style.display = "none"; }}
              />
            </div>
          )}
          <div style={styles.heroInfo}>
            <span style={{ ...styles.platformBadge, background: platformColor }}>
              {product.platform}
            </span>
            <h1 style={styles.title}>{product.title}</h1>
            <p style={styles.price}>{formatPrice(product.price)}</p>
            <div style={styles.meta}>
              {product.rating != null && (
                <span style={styles.metaItem}>
                  ⭐ <strong>{formatRating(product.rating)}</strong>
                </span>
              )}
              {product.reviewCount != null && (
                <span style={styles.metaItem}>
                  {product.reviewCount.toLocaleString()} reviews
                </span>
              )}
            </div>
            {product.url && (
              <a
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.buyBtn}
              >
                Buy on {product.platform} →
              </a>
            )}
          </div>
        </div>

        {/* Cross-platform price bar chart */}
        {results && results.length > 1 && (
          <CrossPlatformChart results={results} currentProduct={product} />
        )}

        {/* Comparison table */}
        {results && results.length > 1 && (
          <ComparisonTable results={results} />
        )}
      </div>
    </div>
  );
}

const styles = {
  page:      { minHeight: "100vh", background: "#0c0c0e" },
  container: { maxWidth: "960px", margin: "0 auto", padding: "32px 24px 64px" },
  notFound:  { textAlign: "center", padding: "80px 20px", fontSize: "18px", color: "#808090" },
  backBtn: {
    background: "none", border: "none", color: "#4ade80",
    fontSize: "14px", fontWeight: 600, padding: "0 0 24px", cursor: "pointer",
  },
  backLink: {
    background: "none", border: "none", color: "#4ade80",
    cursor: "pointer", fontSize: "inherit", textDecoration: "underline",
  },
  hero: {
    background: "#141417", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "16px", padding: "32px",
    display: "flex", gap: "32px", flexWrap: "wrap", alignItems: "flex-start",
  },
  imageWrap: {
    width: "220px", minWidth: "140px", display: "flex",
    alignItems: "center", justifyContent: "center",
    background: "rgba(255,255,255,0.03)", borderRadius: "10px", padding: "20px",
  },
  image:    { maxWidth: "180px", maxHeight: "180px", objectFit: "contain" },
  heroInfo: { flex: 1, minWidth: "220px" },
  platformBadge: {
    display: "inline-block", color: "#fff", fontSize: "11px", fontWeight: 700,
    padding: "4px 14px", borderRadius: "20px", letterSpacing: "0.05em", marginBottom: "14px",
  },
  title: {
    fontSize: "22px", fontWeight: 700, color: "#ffffff",
    lineHeight: 1.4, marginBottom: "12px",
  },
  price:    { fontSize: "32px", fontWeight: 800, color: "#4ade80", marginBottom: "12px" },
  meta:     { display: "flex", gap: "16px", marginBottom: "24px", flexWrap: "wrap" },
  metaItem: { fontSize: "15px", color: "#808090" },
  buyBtn: {
    display: "inline-block", background: "#4ade80", color: "#000",
    fontWeight: 700, fontSize: "15px", padding: "12px 28px",
    borderRadius: "10px", textDecoration: "none",
  },

  /* Chart */
  chartWrap: {
    background: "#141417", border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "16px", padding: "24px", marginTop: "20px",
  },
  chartTitle: { fontSize: "18px", fontWeight: 700, color: "#ffffff", marginBottom: "4px" },
  chartSub:   { fontSize: "13px", color: "#505068", marginBottom: "20px" },
  chartLegend: {
    fontSize: "12px", color: "#505068", marginTop: "12px",
    display: "flex", alignItems: "center", gap: "6px",
  },
  legendDot: {
    display: "inline-block", width: "10px", height: "10px",
    borderRadius: "50%", background: "#4ade80",
  },
};
