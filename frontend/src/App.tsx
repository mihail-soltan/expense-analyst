import { useState } from "react";
import { Chat } from "./components/Chat";
import { LedgerSection } from "./components/LedgerSection";
import { Login } from "./components/Login";
import { Navbar } from "./components/Navbar";
import type { ActiveTab } from "./components/Navbar";
import { Register } from "./components/Register";
import { StatsExport } from "./components/StatsExport";
import { useAuth } from "./context/AuthContext";

export default function App() {
  const { isAuthenticated } = useAuth();
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [notice, setNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("chat");

  if (!isAuthenticated) {
    return (
      <main className="auth-page">
        {authMode === "login" ? (
          <Login
            initialNotice={notice}
            onSwitchToRegister={() => {
              setNotice(null);
              setAuthMode("register");
            }}
          />
        ) : (
          <Register
            onRegistered={(username) => {
              setNotice(`Account "${username}" created. Sign in below.`);
              setAuthMode("login");
            }}
            onSwitchToLogin={() => setAuthMode("login")}
          />
        )}
      </main>
    );
  }

  return (
    <div className="app-shell">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="app-main">
        {activeTab === "chat" && <Chat />}
        {activeTab === "ledger" && <LedgerSection />}
        {activeTab === "report" && <StatsExport />}
      </main>
    </div>
  );
}