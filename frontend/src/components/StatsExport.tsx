import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import {
  fetchCategories,
  fetchExpenses,
  fetchIncomes,
} from "../api/ledger";
import { generateEmailReport } from "../api/report";
import { useAuth } from "../context/AuthContext";
import type { Category, Expense, Income } from "../types";

export function StatsExport() {
  const { activeWorkspaceId } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);

  const [recipientEmail, setRecipientEmail] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    let ignore = false;
    setLoadingStats(true);
    setReportNotice(null);
    setReportError(null);

    Promise.all([
      fetchExpenses(activeWorkspaceId),
      fetchIncomes(activeWorkspaceId),
      fetchCategories(activeWorkspaceId),
    ])
      .then(([exps, incs, cats]) => {
        if (ignore) return;
        setExpenses(exps);
        setIncomes(incs);
        setCategories(cats);
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setLoadingStats(false);
      });

    return () => {
      ignore = true;
    };
  }, [activeWorkspaceId]);

  if (!activeWorkspaceId) {
    return (
      <div className="sketch-card">
        <p style={{ fontFamily: "var(--font-mono)", margin: 0 }}>
          Select or create a workspace in the top bar first.
        </p>
      </div>
    );
  }

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalIncomes = incomes.reduce((sum, i) => sum + Number(i.amount), 0);
  const netBalance = totalIncomes - totalExpenses;

  const categoryMap = new Map(
    categories.map((c) => [c.category_id, c.name])
  );

  // Group expense totals by category
  const byCategory = new Map<string, number>();
  for (const exp of expenses) {
    const label = exp.category_id
      ? categoryMap.get(exp.category_id) ?? `Category #${exp.category_id}`
      : "Uncategorized";
    byCategory.set(label, (byCategory.get(label) ?? 0) + Number(exp.amount));
  }

  const categoryRows = Array.from(byCategory.entries())
    .map(([name, total]) => ({
      name,
      total,
      pct: totalExpenses > 0 ? (total / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  async function handleGenerateReport(e: FormEvent) {
    e.preventDefault();
    if (!activeWorkspaceId) return;

    setSendingReport(true);
    setReportNotice(null);
    setReportError(null);

    try {
      const res = await generateEmailReport(activeWorkspaceId, recipientEmail);
      setReportNotice(
        `Report with charts & LLM summary sent to ${res.recipient}.`
      );
      setRecipientEmail("");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setReportError(
          err.response?.data?.detail || "Failed to generate and send report."
        );
      } else {
        setReportError("Unexpected error generating report.");
      }
    } finally {
      setSendingReport(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <section className="sketch-card">
        <h2 className="section-heading">Export &amp; Email Report</h2>
        <p
          style={{
            fontSize: "0.9rem",
            color: "var(--ink-secondary)",
            marginTop: 0,
          }}
        >
          Generates spending trend &amp; category plots via Matplotlib, writes an
          LLM overview, and emails the attachments.
        </p>

        {reportNotice && <div className="sketch-notice">{reportNotice}</div>}
        {reportError && <div className="sketch-error">{reportError}</div>}

        <form
          onSubmit={handleGenerateReport}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "flex-end",
          }}
        >
          <div style={{ flex: "1 1 260px" }}>
            <label className="sketch-label" htmlFor="report-email">
              RECIPIENT EMAIL (OPTIONAL — DEFAULTS TO YOUR ACCOUNT EMAIL)
            </label>
            <input
              id="report-email"
              className="sketch-input"
              type="email"
              placeholder="you@example.com"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="sketch-btn sketch-btn-primary"
            disabled={sendingReport}
          >
            {sendingReport ? "Generating & Sending..." : "Email Report ->"}
          </button>
        </form>
      </section>

      <section className="sketch-card">
        <h2 className="section-heading">
          Workspace Snapshot {loadingStats ? "(Loading...)" : ""}
        </h2>

        <div className="kpi-grid">
          <div className="kpi-box">
            <p className="kpi-label">Total Income</p>
            <p className="kpi-value">{totalIncomes.toFixed(2)}</p>
          </div>
          <div className="kpi-box">
            <p className="kpi-label">Total Expenses</p>
            <p className="kpi-value">{totalExpenses.toFixed(2)}</p>
          </div>
          <div className="kpi-box">
            <p className="kpi-label">Net Balance</p>
            <p className="kpi-value">
              {netBalance >= 0 ? "+" : ""}
              {netBalance.toFixed(2)}
            </p>
          </div>
          <div className="kpi-box">
            <p className="kpi-label">Entries</p>
            <p className="kpi-value">{expenses.length + incomes.length}</p>
          </div>
        </div>

        <h3
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "0.8rem",
            textTransform: "uppercase",
            marginBottom: "0.75rem",
          }}
        >
          Spending by Category
        </h3>

        {categoryRows.length === 0 ? (
          <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)" }}>
            No expense data to summarize yet.
          </p>
        ) : (
          categoryRows.map((row) => (
            <div key={row.name} className="bar-row">
              <div className="bar-meta">
                <span>{row.name}</span>
                <span>
                  {row.total.toFixed(2)} ({row.pct.toFixed(1)}%)
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{ width: `${Math.min(100, row.pct)}%` }}
                />
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}