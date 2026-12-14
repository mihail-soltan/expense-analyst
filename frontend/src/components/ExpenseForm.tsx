import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { createExpense } from "../api/ledger";
import type { Category, Expense } from "../types";

interface ExpenseFormProps {
  workspaceId: number;
  categories: Category[];
  onCreated: (expense: Expense) => void;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ExpenseForm({
  workspaceId,
  categories,
  onCreated,
}: ExpenseFormProps) {
  const [date, setDate] = useState(todayISO);
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!item.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError("Enter an item and a positive amount.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await createExpense(workspaceId, {
        date,
        item: item.trim(),
        amount: numericAmount,
        category_id: categoryId ? Number(categoryId) : null,
      });
      onCreated(created);
      setItem("");
      setAmount("");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || "Failed to log expense.");
      } else {
        setError("Unexpected error saving expense.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="sketch-card">
      <h2 className="section-heading">Log Expense</h2>
      {error && <div className="sketch-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="sketch-field">
          <label className="sketch-label" htmlFor="exp-item">
            ITEM / DESCRIPTION
          </label>
          <input
            id="exp-item"
            className="sketch-input"
            type="text"
            placeholder="e.g. Cinema tickets, Coffee beans"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            required
          />
        </div>

        <div className="sketch-grid-2" style={{ gap: "0.85rem" }}>
          <div className="sketch-field">
            <label className="sketch-label" htmlFor="exp-amount">
              AMOUNT
            </label>
            <input
              id="exp-amount"
              className="sketch-input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="sketch-field">
            <label className="sketch-label" htmlFor="exp-date">
              DATE
            </label>
            <input
              id="exp-date"
              className="sketch-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="sketch-field">
          <label className="sketch-label" htmlFor="exp-category">
            CATEGORY
          </label>
          <select
            id="exp-category"
            className="sketch-select"
            style={{ width: "100%" }}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="sketch-btn sketch-btn-primary"
          style={{ width: "100%" }}
          disabled={submitting}
        >
          {submitting ? "Saving..." : "Record Expense ->"}
        </button>
      </form>
    </section>
  );
}