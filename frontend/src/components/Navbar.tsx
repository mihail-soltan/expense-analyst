import { useAuth } from "../context/AuthContext";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

export type ActiveTab = "chat" | "ledger" | "report";

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export function Navbar({ activeTab, onSelectTab }: NavbarProps) {
  const { logout } = useAuth();

  return (
    <header className="sketch-navbar">
      <div className="navbar-brand">
        <h1 className="navbar-title">EXPENSE ANALYST</h1>
        <span className="navbar-tag">v1.0 // notebook</span>
      </div>

      <nav className="navbar-tabs" aria-label="Primary sections">
        <button
          type="button"
          className={`sketch-tab ${activeTab === "chat" ? "sketch-tab-active" : ""}`}
          onClick={() => onSelectTab("chat")}
        >
          01. Assistant
        </button>
        <button
          type="button"
          className={`sketch-tab ${activeTab === "ledger" ? "sketch-tab-active" : ""}`}
          onClick={() => onSelectTab("ledger")}
        >
          02. Entries &amp; Categories
        </button>
        <button
          type="button"
          className={`sketch-tab ${activeTab === "report" ? "sketch-tab-active" : ""}`}
          onClick={() => onSelectTab("report")}
        >
          03. Report &amp; Stats
        </button>
      </nav>

      <div className="navbar-controls">
        <WorkspaceSwitcher />
        <button type="button" className="sketch-btn" onClick={logout}>
          Sign Out
        </button>
      </div>
    </header>
  );
}