import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import axios from "axios";
import { askRagAssistant } from "../api/rag";
import { useAuth } from "../context/AuthContext";
import type { ChatMessage } from "../types";

const STARTER_PROMPTS = [
  "How much did I spend this month by category?",
  "What were my top 5 largest expenses?",
  "Compare my total income vs expenses this year.",
];

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Chat() {
  const { activeWorkspaceId } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Reset conversation display when switching workspaces
  useEffect(() => {
    setMessages([]);
    setError(null);
  }, [activeWorkspaceId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    if (!activeWorkspaceId) {
      setError("Select or create a workspace in the top bar first.");
      return;
    }

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
        const answerText = await askRagAssistant(activeWorkspaceId, trimmed);
        const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: answerText || "(Empty response from assistant)",
        timestamp: formatTime(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail || "Assistant failed to answer query."
        );
      } else {
        setError("Unexpected error communicating with the assistant.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendQuestion(input);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuestion(input);
    }
  }

  return (
    <section className="sketch-card chat-notebook">
      <div className="chat-header">
        <h2 className="chat-header-title">
          FINANCIAL ASSISTANT //{" "}
          {activeWorkspaceId
            ? `WORKSPACE #${activeWorkspaceId}`
            : "NO WORKSPACE SELECTED"}
        </h2>
        {messages.length > 0 && (
          <button
            type="button"
            className="sketch-link-btn"
            onClick={() => setMessages([])}
          >
            Clear page
          </button>
        )}
      </div>

      <div className="chat-stream">
        {messages.length === 0 && !loading && (
          <div className="chat-empty">
            <p style={{ fontFamily: "var(--font-mono)", fontSize: "0.9rem" }}>
              Ask a question in plain English. The assistant translates it into
              SQL against your workspace ledger.
            </p>
            <div className="chat-prompts">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="chat-chip"
                  onClick={() => sendQuestion(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <article
            key={msg.id}
            className={`chat-entry ${
              msg.role === "user"
                ? "chat-entry-user"
                : "chat-entry-assistant"
            }`}
          >
            <div className="chat-meta">
              <span>{msg.role === "user" ? "YOU" : "ANALYST"}</span>
              <span>{msg.timestamp}</span>
            </div>
            <div>{msg.content}</div>
          </article>
        ))}

        {loading && (
          <article className="chat-entry chat-entry-assistant">
            <div className="chat-meta">
              <span>ANALYST</span>
              <span>...</span>
            </div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.85rem" }}>
              Querying PostgreSQL ledger...
            </div>
          </article>
        )}

        {error && <div className="sketch-error">{error}</div>}
        <div ref={bottomRef} />
      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <textarea
          className="chat-textarea"
          rows={2}
          placeholder="Ask about your expenses, incomes, or categories... (Enter to send)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button
          type="submit"
          className="sketch-btn sketch-btn-primary"
          disabled={loading || !input.trim()}
        >
          Send -&gt;
        </button>
      </form>
    </section>
  );
}