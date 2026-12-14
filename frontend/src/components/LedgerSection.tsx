import { useEffect, useState } from "react";
import {
  fetchCategories,
  fetchExpenses,
  fetchIncomes,
} from "../api/ledger";
import { useAuth } from "../context/AuthContext";
import type { Category, Expense, Income } from "../types";
import { CategoryForm } from "./CategoryForm";
import { ExpenseForm } from "./ExpenseForm";
import { IncomeForm } from "./IncomeForm";

export function LedgerSection() {
  const { activeWorkspaceId } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    let ignore = false;
    setLoading(true);

    Promise.all([
      fetchCategories(activeWorkspaceId),
      fetchExpenses(activeWorkspaceId),
      fetchIncomes(activeWorkspaceId),
    ])
      .then(([cats, exps, incs]) => {
        if (ignore) return;
        setCategories(cats);
        setExpenses(exps);
        setIncomes(incs);
      })
      .catch(() => {
        // Keep empty lists if endpoints aren't populated yet
      })
      .finally(() => {
        if (!ignore) setLoading(false);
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

  const categoryMap = new Map(
    categories.map((c) => [c.category_id, c.name])
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <CategoryForm
        workspaceId={activeWorkspaceId}
        categories={categories}
        onCreated={(cat) => setCategories((prev) => [...prev, cat])}
      />

      <div className="sketch-grid-2">
        <ExpenseForm
          workspaceId={activeWorkspaceId}
          categories={categories}
          onCreated={(exp) => setExpenses((prev) => [exp, ...prev])}
        />
        <IncomeForm
          workspaceId={activeWorkspaceId}
          onCreated={(inc) => setIncomes((prev) => [inc, ...prev])}
        />
      </div>

      <div className="sketch-grid-2">
        <section className="sketch-card">
          <h2 className="section-heading">
            Recent Expenses ({loading ? "..." : expenses.length})
          </h2>
          <div className="sketch-table-wrap">
            <table className="sketch-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Item</th>
                  <th>Category</th>
                  <th className="num-col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {expenses.slice(0, 8).map((exp) => (
                  <tr key={exp.expense_id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                      {exp.date}
                    </td>
                    <td>{exp.item}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                      {exp.category_id
                        ? categoryMap.get(exp.category_id) ?? `#${exp.category_id}`
                        : "—"}
                    </td>
                    <td className="num-col">
                      {Number(exp.amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
                {!loading && expenses.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ color: "var(--ink-secondary)" }}>
                      No expenses recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="sketch-card">
          <h2 className="section-heading">
            Recent Incomes ({loading ? "..." : incomes.length})
          </h2>
          <div className="sketch-table-wrap">
            <table className="sketch-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Source</th>
                  <th>Invoice</th>
                  <th className="num-col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {incomes.slice(0, 8).map((inc) => (
                  <tr key={inc.income_id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                      {inc.date}
                    </td>
                    <td>{inc.source}</td>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                      {inc.invoice_id || "—"}
                    </td>
                    <td className="num-col">
                      {Number(inc.amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
                {!loading && incomes.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ color: "var(--ink-secondary)" }}>
                      No incomes recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}