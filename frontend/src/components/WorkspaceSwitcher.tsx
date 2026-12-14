import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createWorkspace, fetchWorkspaces } from "../api/workspaces";
import { useAuth } from "../context/AuthContext";
import type { Workspace } from "../types";

export function WorkspaceSwitcher() {
  const { activeWorkspaceId, setActiveWorkspaceId } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const list = await fetchWorkspaces();
        if (ignore) return;
        setWorkspaces(list);

        if (list.length > 0) {
          const exists = list.some((w) => w.workspace_id === activeWorkspaceId);
          if (!exists) {
            setActiveWorkspaceId(list[0].workspace_id);
          }
        } else {
          setActiveWorkspaceId(null);
        }
      } catch {
        // Handled cleanly via empty selector if workspace endpoint isn't wired yet
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [activeWorkspaceId, setActiveWorkspaceId]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      const created = await createWorkspace(trimmed);
      setWorkspaces((prev) => [...prev, created]);
      setActiveWorkspaceId(created.workspace_id);
      setNewName("");
      setCreating(false);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <span className="navbar-tag">Loading ledgers...</span>;
  }

  if (creating) {
    return (
      <form className="workspace-inline-form" onSubmit={handleCreate}>
        <input
          className="workspace-inline-input"
          type="text"
          placeholder="Workspace name..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          autoFocus
          required
        />
        <button
          type="submit"
          className="sketch-btn sketch-btn-primary"
          disabled={submitting}
        >
          {submitting ? "..." : "Save"}
        </button>
        <button
          type="button"
          className="sketch-btn"
          onClick={() => {
            setCreating(false);
            setNewName("");
          }}
        >
          Cancel
        </button>
      </form>
    );
  }

  return (
    <div className="workspace-bar">
      <select
        aria-label="Active workspace"
        className="sketch-select"
        value={activeWorkspaceId ?? ""}
        onChange={(e) =>
          setActiveWorkspaceId(e.target.value ? Number(e.target.value) : null)
        }
      >
        {workspaces.length === 0 && (
          <option value="">No workspaces yet</option>
        )}
        {workspaces.map((ws) => (
          <option key={ws.workspace_id} value={ws.workspace_id}>
            # {ws.name}
          </option>
        ))}
      </select>

      <button
        type="button"
        className="sketch-btn"
        title="New workspace"
        onClick={() => setCreating(true)}
      >
        + New
      </button>
    </div>
  );
}