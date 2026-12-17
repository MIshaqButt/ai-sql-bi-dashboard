"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Copy,
  Database,
  Download,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  parseCsv,
  runNaturalLanguageQuery,
  SAMPLE_CSV,
  toCsv,
} from "@/lib/biEngine";

const QUICK_PROMPTS = [
  "Total revenue by region",
  "Top 3 products by revenue",
  "Average rating by platform",
  "Monthly revenue trend by month",
  "Total active_users by product",
];

export default function HomePage() {
  const [csvText, setCsvText] = useState<string>(SAMPLE_CSV);
  const [datasetName, setDatasetName] = useState<string>("saas_mobile_telemetry.csv");
  const [prompt, setPrompt] = useState<string>("Total revenue by region");
  const [copiedSql, setCopiedSql] = useState(false);

  const dataset = useMemo(() => parseCsv(csvText), [csvText]);
  const result = useMemo(
    () => runNaturalLanguageQuery(dataset, prompt),
    [dataset, prompt],
  );

  const maxChartValue = Math.max(1, ...result.chartData.map((d) => d.value));

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvText(reader.result);
        setDatasetName(file.name);
      }
    };
    reader.readAsText(file);
  };

  const handleExportCsv = () => {
    const csv = toCsv(result.rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bi-query-results.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySql = async () => {
    await navigator.clipboard.writeText(result.sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 1500);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Open-Source Natural-Language BI · Zero API Keys Required
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            AI SQL BI Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload any CSV, ask questions in plain English, inspect auto-generated SQL, and export results.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-emerald-400/60">
            <Upload className="h-4 w-4 text-emerald-400" />
            Upload CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
              }}
            />
          </label>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </header>

      {/* Prompt Bar */}
      <section className="mb-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-sky-400" />
            Active Dataset: <strong className="text-slate-200">{datasetName}</strong> ({dataset.length} rows)
          </span>
          <button
            type="button"
            onClick={() => {
              setCsvText(SAMPLE_CSV);
              setDatasetName("saas_mobile_telemetry.csv");
            }}
            className="text-sky-400 hover:underline"
          >
            Reset Sample Data
          </button>
        </div>

        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask a question in plain English (e.g. Top 3 products by revenue)..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setPrompt(q)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                prompt === q
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* KPI Cards */}
      <section className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {result.kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4"
          >
            <p className="text-xs text-slate-400">{kpi.label}</p>
            <p className="mt-1 truncate text-lg font-bold text-white">{kpi.value}</p>
          </div>
        ))}
      </section>

      {/* Chart + SQL Preview */}
      <section className="mb-6 grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-white">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              Interactive Chart ({result.aggregation} of {result.metricColumn} by {result.groupColumn})
            </h2>
          </div>
          <div className="space-y-3">
            {result.chartData.map((bar) => {
              const pct = Math.max(4, Math.round((bar.value / maxChartValue) * 100));
              return (
                <div key={bar.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-slate-200">{bar.label}</span>
                    <span className="font-mono text-emerald-300">
                      {bar.value.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Generated SQL Preview</h2>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-sky-400"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedSql ? "Copied!" : "Copy SQL"}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-sky-300">
            {result.sql}
          </pre>
          <p className="mt-3 text-xs text-slate-400">{result.summary}</p>
        </div>
      </section>

      {/* Results Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
        <div className="border-b border-slate-800 px-5 py-3 text-sm font-semibold text-white">
          Query Results ({result.rows.length} rows)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/70 text-xs uppercase text-slate-400">
              <tr>
                {result.columns.map((col) => (
                  <th key={col} className="px-5 py-3 font-medium">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {result.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30">
                  {result.columns.map((col) => (
                    <td key={col} className="px-5 py-3 font-mono text-slate-200">
                      {typeof row[col] === "number"
                        ? (row[col] as number).toLocaleString()
                        : String(row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
