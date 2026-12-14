import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { createIncome } from "../api/ledger";
import type { Income } from "../types";

interface IncomeFormProps {
  workspaceId: number;
  onCreated: (income: Income) => void;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function IncomeForm({ workspaceId, onCreated }: IncomeFormProps) {
  const [date, setDate] = useState(todayISO);
  const [source, setSource] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [invoiceId, setInvoiceId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!source.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError("Enter a source and a positive amount.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await createIncome(workspaceId, {
        date,
        source: source.trim(),
        amount: numericAmount,
        description: description.trim() || undefined,
        invoice_id: invoiceId.trim() || undefined,
      });
      onCreated(created);
      setSource("");
      setAmount("");
      setDescription("");
      setInvoiceId("");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || "Failed to log income.");
      } else {
        setError("Unexpected error saving income.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="sketch-card">
      <h2 className="section-heading">Log Income</h2>
      {error && <div className="sketch-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="sketch-field">
          <label className="sketch-label" htmlFor="inc-source">
            SOURCE
          </label>
          <input
            id="inc-source"
            className="sketch-input"
            type="text"
            placeholder="e.g. Salary, Consulting, Client"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            required
          />
        </div>

        <div className="sketch-grid-2" style={{ gap: "0.85rem" }}>
          <div className="sketch-field">
            <label className="sketch-label" htmlFor="inc-amount">
              AMOUNT
            </label>
            <input
              id="inc-amount"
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
            <label className="sketch-label" htmlFor="inc-date">
              DATE
            </label>
            <input
              id="inc-date"
              className="sketch-input"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="sketch-grid-2" style={{ gap: "0.85rem" }}>
          <div className="sketch-field">
            <label className="sketch-label" htmlFor="inc-desc">
              NOTE (OPTIONAL)
            </label>
            <input
              id="inc-desc"
              className="sketch-input"
              type="text"
              placeholder="Details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="sketch-field">
            <label className="sketch-label" htmlFor="inc-invoice">
              INVOICE ID (OPTIONAL)
            </label>
            <input
              id="inc-invoice"
              className="sketch-input"
              type="text"
              placeholder="INV-001"
              value={invoiceId}
              onChange={(e) => setInvoiceId(e.target.value)}
            />
          </div>
        </div>

        <button
          type="submit"
          className="sketch-btn sketch-btn-primary"
          style={{ width: "100%" }}
          disabled={submitting}
        >
          {submitting ? "Saving..." : "Record Income ->"}
        </button>
      </form>
    </section>
  );
}