import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const PLATFORM_COLORS = {
  Flipkart: "#2874f0",
  eBay: "#e53238",
};

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
}

function formatINR(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

/**
 * history: { Flipkart: [{date, price}], eBay: [{date, price}] }
 */
export default function PriceChart({ history }) {
  if (!history || Object.keys(history).length === 0) return null;

  const platforms = Object.keys(history);

  // Build a merged timeline of all dates
  const allDates = [
    ...new Set(
      platforms.flatMap((p) => history[p].map((d) => d.date))
    ),
  ].sort();

  if (allDates.length < 1) return null;

  // Build chart data — one point per date, all platforms
  const chartData = allDates.map((date) => {
    const point = { date: formatDate(date) };
    platforms.forEach((p) => {
      const match = history[p].find((d) => d.date === date);
      if (match) point[p] = match.price;
    });
    return point;
  });

  return (
    <div style={styles.wrap}>
      <h2 style={styles.heading}>Price History</h2>
      <p style={styles.sub}>
        Prices tracked across {allDates.length} search
        {allDates.length !== 1 ? "es" : ""}
      </p>
      <ResponsiveContainer width="100%" height={280}>
        <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            {platforms.map((p) => (
              <linearGradient key={p} id={`grad-${p}`} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor={PLATFORM_COLORS[p] || "#6b7280"}
                  stopOpacity={0.2}
                />
                <stop
                  offset="95%"
                  stopColor={PLATFORM_COLORS[p] || "#6b7280"}
                  stopOpacity={0}
                />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-100)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: "var(--gray-400)" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 12, fill: "var(--gray-400)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip formatter={(value) => formatINR(value)} />
          <Legend />
          {platforms.map((p) => (
            <Area
              key={p}
              type="monotone"
              dataKey={p}
              stroke={PLATFORM_COLORS[p] || "#6b7280"}
              strokeWidth={2}
              fill={`url(#grad-${p})`}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
              connectNulls
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const styles = {
  wrap: {
    background: "#fff",
    borderRadius: "var(--radius)",
    boxShadow: "var(--shadow)",
    padding: "24px",
    marginTop: "24px",
  },
  heading: {
    fontSize: "18px",
    fontWeight: 700,
    color: "var(--gray-900)",
    marginBottom: "4px",
  },
  sub: {
    fontSize: "13px",
    color: "var(--gray-400)",
    marginBottom: "20px",
  },
};
