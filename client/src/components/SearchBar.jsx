import { useState } from "react";

export default function SearchBar({ onSearch, loading }) {
  const [input, setInput] = useState("");
  const [focused, setFocused] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    const q = input.trim();
    if (q) onSearch(q);
  }

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <div style={{
        ...styles.inputWrap,
        borderColor: focused ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.1)",
      }}>
        <span style={styles.icon}>🔍</span>
        <input
          style={styles.input}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search for a product… e.g. iPhone 16, Samsung TV"
          disabled={loading}
          autoFocus
        />
      </div>
      <button
        style={{ ...styles.button, opacity: loading ? 0.6 : 1 }}
        type="submit"
        disabled={loading}
        onMouseEnter={e => { if (!loading) e.currentTarget.style.background = "#e0e0e0"; }}
        onMouseLeave={e => { e.currentTarget.style.background = "#ffffff"; }}
      >
        {loading ? "Searching…" : "Compare Prices"}
      </button>
    </form>
  );
}

const styles = {
  form: {
    display: "flex",
    gap: "10px",
    width: "100%",
    maxWidth: "680px",
    margin: "0 auto",
    flexWrap: "wrap",
  },
  inputWrap: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "12px",
    padding: "0 16px",
    minWidth: "200px",
    transition: "border-color 0.2s",
  },
  icon: { fontSize: "16px", marginRight: "10px", userSelect: "none" },
  input: {
    flex: 1,
    border: "none",
    outline: "none",
    fontSize: "15px",
    padding: "14px 0",
    background: "transparent",
    color: "#ffffff",
    fontFamily: "inherit",
  },
  button: {
    background: "#ffffff",
    color: "#0c0c0e",
    border: "none",
    borderRadius: "12px",
    padding: "14px 28px",
    fontSize: "15px",
    fontWeight: 600,
    whiteSpace: "nowrap",
    transition: "background 0.15s",
    cursor: "pointer",
    fontFamily: "inherit",
  },
};
