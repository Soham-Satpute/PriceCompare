export default function SkeletonCard() {
  return (
    <div style={styles.card}>
      <div style={styles.imageWrap}>
        <div className="skeleton" style={styles.image} />
      </div>
      <div style={styles.body}>
        <div style={styles.platformRow}>
          <div className="skeleton" style={styles.dot} />
          <div className="skeleton" style={styles.platformName} />
        </div>
        <div className="skeleton" style={styles.titleLine1} />
        <div className="skeleton" style={styles.titleLine2} />
        <div className="skeleton" style={styles.price} />
        <div style={styles.metaRow}>
          <div className="skeleton" style={styles.rating} />
          <div className="skeleton" style={styles.reviews} />
        </div>
      </div>
      <div className="skeleton" style={styles.btn} />
    </div>
  );
}

const styles = {
  card: {
    background: "#141417",
    borderRadius: "14px",
    border: "1px solid rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  imageWrap: {
    height: "180px",
    display: "flex", alignItems: "center", justifyContent: "center",
    background: "#101013",
    padding: "20px",
    borderBottom: "1px solid rgba(255,255,255,0.05)",
  },
  image: { width: "100px", height: "100px", borderRadius: "8px" },
  body: { padding: "16px" },
  platformRow: { display: "flex", alignItems: "center", gap: "6px", marginBottom: "10px" },
  dot: { width: "6px", height: "6px", borderRadius: "50%" },
  platformName: { height: "10px", width: "70px" },
  titleLine1: { height: "13px", width: "92%", marginBottom: "7px" },
  titleLine2: { height: "13px", width: "60%", marginBottom: "14px" },
  price: { height: "24px", width: "40%", marginBottom: "12px" },
  metaRow: { display: "flex", gap: "8px" },
  rating: { height: "20px", width: "50px", borderRadius: "6px" },
  reviews: { height: "20px", width: "70px", borderRadius: "6px" },
  btn: { height: "42px", borderRadius: 0, margin: 0 },
};
