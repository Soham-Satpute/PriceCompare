import { formatPrice, formatRating, computeSavings, computeDealScores, getSellerTrust, SELLER_TRUST_META } from "../utils/valueScore";

const PLATFORM_META = {
  "Reliance Digital": { color: "#f87171",  label: "Reliance Digital" },
  "Flipkart":         { color: "#60a5fa",  label: "Flipkart"         },
  "Amazon":           { color: "#fb923c",  label: "Amazon"           },
  "Amazon.in":        { color: "#fb923c",  label: "Amazon.in"        },
  "Apple":            { color: "#a0a0b0",  label: "Apple"            },
  "Snapdeal":         { color: "#f87171",  label: "Snapdeal"         },
  "Shopclues":        { color: "#fbbf24",  label: "Shopclues"        },
  "Croma":            { color: "#4ade80",  label: "Croma"            },
  "bigbasket.com":    { color: "#4ade80",  label: "BigBasket"        },
  "Cashify":          { color: "#a78bfa",  label: "Cashify"          },
};

const DEFAULT_META = { color: "#a0a0b0", label: null };

/** Deal Score ring — small SVG arc */
function ScoreRing({ score }) {
  const radius = 18;
  const circ   = 2 * Math.PI * radius;
  const fill   = (score / 100) * circ;
  const color  = score >= 75 ? "#4ade80" : score >= 50 ? "#fbbf24" : "#f87171";

  return (
    <div style={styles.scoreWrap} title={`Deal Score: ${score}/100`}>
      <svg width="44" height="44" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="22" cy="22" r={radius} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="3" />
        <circle
          cx="22" cy="22" r={radius} fill="none"
          stroke={color} strokeWidth="3"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <div style={{ ...styles.scoreLabel, color }}>{score}</div>
    </div>
  );
}

export default function ProductCard({ product, badge, index = 0, suspicious = false, allResults = [] }) {
  const meta  = PLATFORM_META[product.platform] || DEFAULT_META;
  const label = meta.label || product.platform;

  // Deal Score
  const dealScores = computeDealScores(allResults);
  const scoreInfo  = dealScores[product._id || product.url];

  // Savings highlight
  const savingsInfo = computeSavings(allResults);
  const isCheapest  = savingsInfo && product.price === savingsInfo.min;

  // Seller trust
  const trust     = getSellerTrust(product.platform);
  const trustMeta = SELLER_TRUST_META[trust];

  return (
    <div
      className="card-animate"
      style={{
        ...styles.card,
        animationDelay: `${Math.min(index * 0.04, 0.4)}s`,
        ...(suspicious ? { borderColor: "rgba(251,146,60,0.35)" } : {}),
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background    = "#1a1a1f";
        e.currentTarget.style.borderColor   = suspicious ? "rgba(251,146,60,0.5)" : "rgba(255,255,255,0.14)";
        e.currentTarget.style.transform     = "translateY(-2px)";
        e.currentTarget.style.boxShadow     = "0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.1)";
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background    = "#141417";
        e.currentTarget.style.borderColor   = suspicious ? "rgba(251,146,60,0.35)" : "rgba(255,255,255,0.08)";
        e.currentTarget.style.transform     = "translateY(0)";
        e.currentTarget.style.boxShadow     = "0 1px 3px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)";
      }}
    >
      {/* Suspicious warning strip */}
      {suspicious && (
        <div style={styles.suspiciousStrip}>
          ⚠️ Unusually cheap — verify the seller
        </div>
      )}

      {/* Badge */}
      {badge && !suspicious && (
        <div style={styles.badge}>{badge}</div>
      )}

      {/* Image + Score Ring overlay */}
      <div style={styles.imageWrap}>
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            style={styles.image}
            onError={e => { e.target.style.display = "none"; }}
          />
        ) : (
          <span style={styles.imageFallback}>🛍️</span>
        )}
        {/* Deal Score ring — bottom-left of image area */}
        {scoreInfo && (
          <div style={styles.scoreCorner}>
            <ScoreRing score={scoreInfo.score} />
          </div>
        )}
      </div>

      {/* Body */}
      <div style={styles.body}>
        {/* Platform + Trust badge row */}
        <div style={styles.platformRow}>
          <span style={{ ...styles.platformDot, background: meta.color }} />
          <span style={{ ...styles.platformLabel, color: meta.color }}>{label}</span>
          <span style={{
            ...styles.trustBadge,
            color:       trustMeta.color,
            background:  trustMeta.bg,
            border:      `1px solid ${trustMeta.border}`,
          }}>
            {trustMeta.label}
          </span>
        </div>

        <p style={styles.title}>{product.title}</p>
        <p style={styles.price}>{formatPrice(product.price)}</p>

        {/* Savings highlight on cheapest card */}
        {isCheapest && savingsInfo && savingsInfo.savings > 0 && (
          <div style={styles.savingsChip}>
            🎉 Save {formatPrice(savingsInfo.savings)} vs highest price
          </div>
        )}

        {(product.rating !== null || product.reviewCount !== null) && (
          <div style={styles.metaRow}>
            {product.rating !== null && (
              <span style={styles.ratingBadge}>★ {formatRating(product.rating)}</span>
            )}
            {product.reviewCount !== null && (
              <span style={styles.reviewCount}>
                {product.reviewCount.toLocaleString()} reviews
              </span>
            )}
          </div>
        )}
      </div>

      {/* CTA */}
      {product.url && (
        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          style={styles.buyBtn}
          onMouseEnter={e => {
            e.currentTarget.style.background = "rgba(255,255,255,0.06)";
            e.currentTarget.style.color      = "#ffffff";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color      = "#a0a0b0";
          }}
        >
          View on {label} →
        </a>
      )}
    </div>
  );
}

const styles = {
  card: {
    position: "relative",
    background: "#141417",
    borderRadius: "14px",
    border: "1px solid rgba(255,255,255,0.08)",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    transition: "background 0.2s, border-color 0.2s, transform 0.2s, box-shadow 0.2s",
    boxShadow: "0 1px 3px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)",
  },
  badge: {
    position: "absolute",
    top: "12px", right: "12px",
    background: "#ffffff",
    color: "#0c0c0e",
    fontSize: "10px",
    fontWeight: 700,
    padding: "3px 10px",
    borderRadius: "100px",
    zIndex: 2,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
  },
  suspiciousStrip: {
    background: "rgba(251,146,60,0.10)",
    borderBottom: "1px solid rgba(251,146,60,0.2)",
    color: "#fb923c",
    fontSize: "11px",
    fontWeight: 600,
    padding: "7px 14px",
    letterSpacing: "0.02em",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  imageWrap: {
    position: "relative",
    height: "180px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#101013",
    padding: "20px",
    borderBottom: "1px solid rgba(255,255,255,0.05)",
  },
  image: {
    maxWidth: "100%",
    maxHeight: "140px",
    objectFit: "contain",
    filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.6))",
  },
  imageFallback: { fontSize: "36px", opacity: 0.2 },

  /* Deal Score ring */
  scoreCorner: {
    position: "absolute",
    bottom: "8px",
    left: "10px",
  },
  scoreWrap: {
    position: "relative",
    width: "44px",
    height: "44px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreLabel: {
    position: "absolute",
    fontSize: "11px",
    fontWeight: 800,
    letterSpacing: "-0.03em",
  },

  body: { padding: "16px", flex: 1 },
  platformRow: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    marginBottom: "10px",
    flexWrap: "wrap",
  },
  platformDot: {
    width: "6px", height: "6px", borderRadius: "50%", flexShrink: 0,
  },
  platformLabel: {
    fontSize: "11px", fontWeight: 600, letterSpacing: "0.04em",
    textTransform: "uppercase",
  },
  trustBadge: {
    fontSize: "9px",
    fontWeight: 700,
    padding: "2px 7px",
    borderRadius: "100px",
    letterSpacing: "0.03em",
    marginLeft: "auto",
    whiteSpace: "nowrap",
  },
  title: {
    fontSize: "13px",
    color: "#c0c0d8",
    lineHeight: 1.5,
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    marginBottom: "12px",
    fontWeight: 400,
  },
  price: {
    fontSize: "20px",
    fontWeight: 700,
    color: "#ffffff",
    marginBottom: "10px",
    letterSpacing: "-0.02em",
  },
  savingsChip: {
    display: "inline-block",
    marginBottom: "10px",
    background: "rgba(74,222,128,0.10)",
    border: "1px solid rgba(74,222,128,0.22)",
    color: "#4ade80",
    fontSize: "11px",
    fontWeight: 600,
    padding: "4px 10px",
    borderRadius: "8px",
    letterSpacing: "0.02em",
  },
  metaRow: { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" },
  ratingBadge: {
    background: "rgba(251,191,36,0.1)",
    color: "#fbbf24",
    fontSize: "11px", fontWeight: 600,
    padding: "3px 8px", borderRadius: "6px",
  },
  reviewCount: { fontSize: "11px", color: "#505068" },
  buyBtn: {
    display: "block",
    textAlign: "center",
    background: "transparent",
    color: "#a0a0b0",
    fontWeight: 500,
    fontSize: "13px",
    padding: "12px 16px",
    borderTop: "1px solid rgba(255,255,255,0.06)",
    transition: "background 0.15s, color 0.15s",
  },
};
