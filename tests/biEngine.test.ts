import test from "node:test";
import assert from "node:assert/strict";
import {
  parseCsv,
  runNaturalLanguageQuery,
  SAMPLE_CSV,
  toCsv,
} from "../src/lib/biEngine.ts";

test("parseCsv parses sample dataset with numeric inference", () => {
  const rows = parseCsv(SAMPLE_CSV);
  assert.equal(rows.length, 12);
  assert.equal(typeof rows[0].revenue, "number");
  assert.equal(rows[0].region, "North America");
});

test("runNaturalLanguageQuery generates GROUP BY SQL and aggregates revenue by region", () => {
  const rows = parseCsv(SAMPLE_CSV);
  const res = runNaturalLanguageQuery(rows, "Total revenue by region");
  assert.equal(res.aggregation, "SUM");
  assert.equal(res.groupColumn, "region");
  assert.equal(res.metricColumn, "revenue");
  assert.ok(res.sql.includes("GROUP BY region"));
  assert.equal(res.chartData[0].label, "North America");
});

test("runNaturalLanguageQuery supports AVG and LIMIT", () => {
  const rows = parseCsv(SAMPLE_CSV);
  const res = runNaturalLanguageQuery(rows, "Top 2 products by average rating");
  assert.equal(res.aggregation, "AVG");
  assert.equal(res.chartData.length, 2);
  assert.ok(res.sql.includes("LIMIT 2"));
});

test("toCsv exports query results cleanly", () => {
  const csv = toCsv([
    { region: "North America", sum_revenue: 143600 },
    { region: "Europe", sum_revenue: 113400 },
  ]);
  assert.ok(csv.startsWith("region,sum_revenue\n"));
  assert.ok(csv.includes("North America,143600"));
});
