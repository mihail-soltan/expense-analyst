import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { createCategory } from "../api/ledger";
import type { Category } from "../types";

interface CategoryFormProps {
  workspaceId: number;
  categories: Category[];
  onCreated: (category: Category) => void;
}

export function CategoryForm({
  workspaceId,
  categories,
  onCreated,
}: CategoryFormProps) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await createCategory(workspaceId, trimmed);
      onCreated(created);
      setName("");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail || "Could not add category.");
      } else {
        setError("Unexpected error creating category.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="sketch-card">
      <h2 className="section-heading">Categories</h2>

      {categories.length > 0 ? (
        <div className="tag-cloud">
          {categories.map((cat) => (
            <span key={cat.category_id} className="sketch-pill">
              #{cat.name}
            </span>
          ))}
        </div>
      ) : (
        <p style={{ fontSize: "0.85rem", color: "var(--ink-secondary)" }}>
          No categories yet. Add one below before logging expenses.
        </p>
      )}

      {error && <div className="sketch-error">{error}</div>}

      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}
      >
        <div style={{ flex: 1 }}>
          <label className="sketch-label" htmlFor="cat-name">
            NEW CATEGORY NAME
          </label>
          <input
            id="cat-name"
            className="sketch-input"
            type="text"
            placeholder="e.g. Groceries, Rent, Utilities"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          className="sketch-btn sketch-btn-primary"
          disabled={submitting}
        >
          {submitting ? "..." : "+ Add"}
        </button>
      </form>
    </section>
  );
}