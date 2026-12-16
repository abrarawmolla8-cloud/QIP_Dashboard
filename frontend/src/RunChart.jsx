function getPeriodOrder(period) {
  if (String(period).toLowerCase() === "baseline") return 0;

  const match = String(period).match(/week\s*(\d+)/i);
  if (match) return Number(match[1]);

  return 999;
}

function MeasureChart({
  title,
  subtitle,
  points,
  target,
  color,
  showTarget = false
}) {
  if (!points.length) {
    return (
      <section style={cardStyle}>
        <h3 style={headingStyle}>{title}</h3>
        <p style={{ color: "#64748b" }}>
          No valid observations are available for this measure.
        </p>
      </section>
    );
  }

  const width = 960;
  const height = 390;
  const left = 65;
  const right = 25;
  const top = 35;
  const bottom = 105;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;

  const x = (index) =>
    points.length === 1
      ? left + plotWidth / 2
      : left + (index / (points.length - 1)) * plotWidth;

  const y = (value) => top + ((100 - value) / 100) * plotHeight;

  const values = points.map((point) => point.value);
  const sortedValues = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sortedValues.length / 2);

  const median = sortedValues.length % 2
    ? sortedValues[middle]
    : (sortedValues[middle - 1] + sortedValues[middle]) / 2;

  const targetValue =
    target === "" || target === null || target === undefined
      ? null
      : Number(target);

  const hasTarget =
    showTarget &&
    Number.isFinite(targetValue) &&
    targetValue >= 0 &&
    targetValue <= 100;

  const linePath = points
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${x(index)} ${y(point.value)}`
    )
    .join(" ");

  return (
    <section style={cardStyle}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 10,
        marginBottom: 8
      }}>
        <div>
          <h3 style={headingStyle}>{title}</h3>
          <p style={{ margin: "5px 0", color: "#64748b", fontSize: 13 }}>
            {subtitle}
          </p>
        </div>

        <div style={{
          background: "#f1f5f9",
          color: "#334155",
          borderRadius: 8,
          padding: "8px 12px",
          fontSize: 13,
          fontWeight: 600
        }}>
          {points.length} observations
        </div>
      </div>

      <div style={{ width: "100%", overflowX: "auto" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title} run chart`}
          style={{
            width: "100%",
            minWidth: 650,
            height: "auto",
            display: "block"
          }}
        >
          {[0, 20, 40, 60, 80, 100].map((tick) => (
            <g key={tick}>
              <line
                x1={left}
                x2={width - right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="#e2e8f0"
              />
              <text
                x={left - 12}
                y={y(tick) + 4}
                textAnchor="end"
                fontSize="12"
                fill="#64748b"
              >
                {tick}%
              </text>
            </g>
          ))}

          <line
            x1={left}
            x2={left}
            y1={top}
            y2={top + plotHeight}
            stroke="#94a3b8"
          />

          <line
            x1={left}
            x2={width - right}
            y1={top + plotHeight}
            y2={top + plotHeight}
            stroke="#94a3b8"
          />

          {hasTarget && (
            <>
              <line
                x1={left}
                x2={width - right}
                y1={y(targetValue)}
                y2={y(targetValue)}
                stroke="#16a34a"
                strokeWidth="2"
                strokeDasharray="8 5"
              />
              <text
                x={width - right - 4}
                y={y(targetValue) - 8}
                textAnchor="end"
                fontSize="12"
                fill="#15803d"
                fontWeight="600"
              >
                SMART Aim target: {targetValue.toFixed(1)}%
              </text>
            </>
          )}

          <line
            x1={left}
            x2={width - right}
            y1={y(median)}
            y2={y(median)}
            stroke="#d97706"
            strokeWidth="2"
            strokeDasharray="7 5"
          />

          <text
            x={width - right - 4}
            y={y(median) - 8}
            textAnchor="end"
            fontSize="12"
            fill="#b45309"
          >
            Median: {median.toFixed(1)}%
          </text>

          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {points.map((point, index) => (
            <g key={point.id}>
              <circle
                cx={x(index)}
                cy={y(point.value)}
                r="5"
                fill={color}
                stroke="#ffffff"
                strokeWidth="2"
              >
                <title>
                  {point.period}: {point.value.toFixed(1)}%
                  {point.detail ? ` (${point.detail})` : ""}
                  {point.stage ? ` — ${point.stage}` : ""}
                </title>
              </circle>

              <text
                x={x(index)}
                y={top + plotHeight + 22}
                textAnchor="middle"
                fontSize="11"
                fill="#334155"
              >
                {point.period}
              </text>

              <text
                x={x(index)}
                y={top + plotHeight + 42}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
              >
                {point.stage.replace("PDSA Cycle ", "PDSA ")}
              </text>

              <text
                x={x(index)}
                y={y(point.value) - 12}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill={color}
              >
                {point.value.toFixed(1)}%
              </text>
            </g>
          ))}

          <text
            x="17"
            y={top + plotHeight / 2}
            transform={`rotate(-90 17 ${top + plotHeight / 2})`}
            textAnchor="middle"
            fontSize="12"
            fill="#475569"
          >
            Performance (%)
          </text>
        </svg>
      </div>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 20,
        marginTop: 10,
        fontSize: 12,
        color: "#475569"
      }}>
        <span>Observed performance</span>
        <span>Median reference line</span>
        {hasTarget && (
          <span>SMART Aim target: {targetValue.toFixed(1)}%</span>
        )}
      </div>

      <p style={{ fontSize: 12, color: "#64748b", marginBottom: 0 }}>
        The median is calculated independently from the observations shown.
        It is not a statistical control limit.
      </p>
    </section>
  );
}

const cardStyle = {
  background: "#ffffff",
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 20,
  marginBottom: 24,
  boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
};

const headingStyle = {
  margin: 0,
  fontSize: 19,
  color: "#0f172a"
};

export default function RunChart({ records = [], target = "" }) {
  const orderedRecords = [...records].sort((a, b) =>
    getPeriodOrder(a.content?.period) - getPeriodOrder(b.content?.period)
  );

  const outcomePoints = orderedRecords
    .map((record) => {
      const content = record.content || {};
      const num = Number(content.num);
      const den = Number(content.den);

      if (
        !content.period ||
        content.num === "" ||
        content.num === null ||
        content.den === "" ||
        content.den === null ||
        !Number.isFinite(num) ||
        !Number.isFinite(den) ||
        den <= 0 ||
        num < 0 ||
        num > den
      ) return null;

      return {
        id: record.id,
        period: String(content.period),
        stage: String(content.stage || ""),
        num,
        den,
        value: (num / den) * 100,
        detail: `${num}/${den}`
      };
    })
    .filter(Boolean);

  const processPoints = orderedRecords
    .map((record) => {
      const content = record.content || {};
      const num = Number(content.procNum);
      const den = Number(content.procDen);

      if (
        !content.period ||
        content.procNum === "" ||
        content.procNum === null ||
        content.procDen === "" ||
        content.procDen === null ||
        !Number.isFinite(num) ||
        !Number.isFinite(den) ||
        den <= 0 ||
        num < 0 ||
        num > den
      ) return null;

      return {
        id: record.id,
        period: String(content.period),
        stage: String(content.stage || ""),
        value: (num / den) * 100,
        detail: `${num}/${den}`
      };
    })
    .filter(Boolean);

  const balancingPoints = orderedRecords
    .map((record) => {
      const content = record.content || {};

      if (
        !content.period ||
        content.bal === "" ||
        content.bal === null ||
        content.bal === undefined
      ) return null;

      const value = Number(content.bal);

      if (!Number.isFinite(value) || value < 0 || value > 100) {
        return null;
      }

      return {
        id: record.id,
        period: String(content.period),
        stage: String(content.stage || ""),
        value
      };
    })
    .filter(Boolean);

  return (
    <div>
      <MeasureChart
        title="1. Outcome Measure"
        subtitle="Outcome numerator ÷ outcome denominator × 100"
        points={outcomePoints}
        target={target}
        showTarget={true}
        color="#2563eb"
      />

      <MeasureChart
        title="2. Process Measure"
        subtitle="Process numerator ÷ process denominator × 100"
        points={processPoints}
        color="#0d9488"
      />

      <MeasureChart
        title="3. Balancing Measure"
        subtitle="Balancing measure value entered directly as a percentage"
        points={balancingPoints}
        color="#7c3aed"
      />
    </div>
  );
}
