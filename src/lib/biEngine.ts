export type DataRow = Record<string, string | number>;

export interface BiQueryResult {
  sql: string;
  summary: string;
  groupColumn: string;
  metricColumn: string;
  aggregation: "SUM" | "AVG" | "COUNT" | "MAX" | "MIN";
  chartData: Array<{ label: string; value: number }>;
  columns: string[];
  rows: DataRow[];
  kpis: Array<{ label: string; value: string }>;
}

export const SAMPLE_CSV = `month,region,platform,product,revenue,active_users,rating
2026-07,North America,iOS,DiDconn Vault,48200,14200,4.9
2026-07,Europe,Android,DiDconn Vault,31400,11800,4.7
2026-07,Middle East,iOS,Travel eSIM Pro,29800,9400,4.8
2026-07,Asia Pacific,Android,FitPulse Coach,22600,15100,4.6
2026-08,North America,iOS,DiDconn Vault,53900,16100,4.9
2026-08,Europe,iOS,Travel eSIM Pro,37200,12400,4.8
2026-08,Middle East,Android,QuickRide Fleet,28900,10900,4.5
2026-08,Asia Pacific,iOS,FitPulse Coach,26400,16800,4.7
2026-09,North America,Android,QuickRide Fleet,41500,13900,4.6
2026-09,Europe,iOS,DiDconn Vault,44800,14700,4.9
2026-09,Middle East,iOS,Travel eSIM Pro,35600,11600,4.8
2026-09,Asia Pacific,Android,HealthSync AI,33100,14300,4.8`;

export function parseCsv(csvText: string): DataRow[] {
  const lines = csvText
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        out.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const headers = splitLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9_]+/g, "_"),
  );

  return lines.slice(1).map((line) => {
    const values = splitLine(line);
    const row: DataRow = {};
    headers.forEach((h, idx) => {
      const raw = values[idx] ?? "";
      const num = Number(raw);
      row[h] = raw !== "" && !Number.isNaN(num) ? num : raw;
    });
    return row;
  });
}

export function toCsv(rows: DataRow[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    return s.includes(",") || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");
}

export function runNaturalLanguageQuery(
  dataset: DataRow[],
  prompt: string,
): BiQueryResult {
  if (dataset.length === 0) {
    return {
      sql: "-- Upload a CSV dataset to run queries",
      summary: "No rows loaded.",
      groupColumn: "",
      metricColumn: "",
      aggregation: "SUM",
      chartData: [],
      columns: [],
      rows: [],
      kpis: [],
    };
  }

  const allCols = Object.keys(dataset[0]);
  const numericCols = allCols.filter((c) => typeof dataset[0][c] === "number");
  const stringCols = allCols.filter((c) => typeof dataset[0][c] === "string");
  const lower = prompt.toLowerCase();

  // Detect aggregation
  let aggregation: BiQueryResult["aggregation"] = "SUM";
  if (/\b(avg|average|mean)\b/.test(lower)) aggregation = "AVG";
  else if (/\b(count|how many|number of)\b/.test(lower)) aggregation = "COUNT";
  else if (/\b(max|highest|peak)\b/.test(lower)) aggregation = "MAX";
  else if (/\b(min|lowest)\b/.test(lower)) aggregation = "MIN";

  // Detect metric column
  const metricColumn =
    numericCols.find((c) => lower.includes(c.replace(/_/g, " ")) || lower.includes(c)) ||
    numericCols[0] ||
    allCols[0];

  // Detect group-by column
  const groupColumn =
    stringCols.find((c) => lower.includes(c.replace(/_/g, " ")) || lower.includes(c)) ||
    stringCols[0] ||
    allCols[0];

  // Detect optional LIMIT N
  const limitMatch = /\b(?:top|limit)\s+(\d+)\b/.exec(lower);
  const limit = limitMatch ? Math.max(1, Number(limitMatch[1])) : null;
  const sortAsc = /\b(asc|lowest|bottom|chronological|trend|month)\b/.test(lower);

  // Group & aggregate
  const buckets = new Map<string, number[]>();
  for (const row of dataset) {
    const key = String(row[groupColumn] ?? "Unknown");
    const val = Number(row[metricColumn] ?? 0);
    const list = buckets.get(key) ?? [];
    list.push(Number.isNaN(val) ? 0 : val);
    buckets.set(key, list);
  }

  const metricAlias = `${aggregation.toLowerCase()}_${metricColumn}`;
  let aggregated = Array.from(buckets.entries()).map(([label, vals]) => {
    let value = 0;
    if (aggregation === "SUM") value = vals.reduce((a, b) => a + b, 0);
    else if (aggregation === "AVG")
      value = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
    else if (aggregation === "COUNT") value = vals.length;
    else if (aggregation === "MAX") value = Math.max(...vals);
    else if (aggregation === "MIN") value = Math.min(...vals);

    return {
      label,
      value: Math.round(value * 100) / 100,
    };
  });

  aggregated.sort((a, b) =>
    groupColumn === "month"
      ? a.label.localeCompare(b.label)
      : sortAsc
        ? a.value - b.value
        : b.value - a.value,
  );

  if (limit) {
    aggregated = aggregated.slice(0, limit);
  }

  const orderClause =
    groupColumn === "month"
      ? `ORDER BY ${groupColumn} ASC`
      : `ORDER BY ${metricAlias} ${sortAsc ? "ASC" : "DESC"}`;
  const limitClause = limit ? `\nLIMIT ${limit}` : "";
  const sql = `SELECT\n  ${groupColumn},\n  ROUND(${aggregation}(${metricColumn}), 2) AS ${metricAlias}\nFROM uploaded_dataset\nGROUP BY ${groupColumn}\n${orderClause}${limitClause};`;

  const totalMetric = aggregated.reduce((acc, item) => acc + item.value, 0);
  const topItem = aggregated[0];

  const resultRows: DataRow[] = aggregated.map((item) => ({
    [groupColumn]: item.label,
    [metricAlias]: item.value,
  }));

  return {
    sql,
    summary: `Computed ${aggregation}(${metricColumn}) grouped by ${groupColumn} across ${dataset.length} rows (${aggregated.length} groups).`,
    groupColumn,
    metricColumn,
    aggregation,
    chartData: aggregated,
    columns: [groupColumn, metricAlias],
    rows: resultRows,
    kpis: [
      { label: "Total Rows Analyzed", value: String(dataset.length) },
      { label: "Groups Returned", value: String(aggregated.length) },
      {
        label: `Top ${groupColumn}`,
        value: topItem ? `${topItem.label} (${topItem.value.toLocaleString()})` : "—",
      },
      {
        label: `Aggregate Total`,
        value: (Math.round(totalMetric * 100) / 100).toLocaleString(),
      },
    ],
  };
}
