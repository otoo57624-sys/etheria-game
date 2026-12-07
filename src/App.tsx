import React, { useEffect, useState } from "react";
import { GameProvider, useGame } from "./game/GameProvider";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import EventModal from "./components/EventModal";
import StartScreen from "./pages/StartScreen";
import Creation from "./pages/Creation";
import Overview from "./pages/Overview";
import Character from "./pages/Character";
import Family from "./pages/Family";
import Relationships from "./pages/Relationships";
import Career from "./pages/Career";
import Magic from "./pages/Magic";
import Inventory from "./pages/Inventory";
import WorldMap from "./pages/WorldMap";
import Kingdoms from "./pages/Kingdoms";
import History from "./pages/History";
import Achievements from "./pages/Achievements";
import Settings from "./pages/Settings";
import { IconForName } from "./components/ui";
import type { Toast } from "./game/GameProvider";

void React;

function Toasts() {
  const { toasts } = useGame();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[min(380px,calc(100vw-32px))] flex-col gap-2" aria-live="polite">
      {toasts.map((toast: Toast) => (
        <div key={toast.id} className={`toast ${toast.tone === "error" ? "toast-error" : toast.tone === "achievement" ? "toast-gold" : ""}`}>
          <span className={`mt-0.5 flex-shrink-0 ${toast.tone === "error" ? "text-[#e3a58f]" : "text-[#dcc58f]"}`}>
            <IconForName name={toast.tone === "error" ? "AlertTriangle" : toast.tone === "achievement" ? "Trophy" : "Info"} size={14} />
          </span>
          <span className="leading-relaxed">{toast.message}</span>
        </div>
      ))}
    </div>
  );
}

function BootScreen() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0d1a17] text-[#efe7d6]">
      <img src="/images/etheria-dusk.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a1512]/80 to-[#0a1512]" />
      <div className="stars absolute inset-0 opacity-60" />
      <div className="relative flex flex-col items-center">
        <span className="relative mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#d5bd8b]/40 bg-[#d5bd8b]/10 floaty">
          <span className="absolute h-9 w-9 rotate-45 border border-[#d5bd8b]/25" />
          <span className="font-serif text-[30px] text-[#e9d5a5]">E</span>
        </span>
        <div className="font-display text-[22px] tracking-[0.34em] text-[#f2e9d7]">ETHERIA</div>
        <div className="mt-2 font-serif text-[12px] italic tracking-wide text-[#a5b1a3]">Opening the chronicles…</div>
        <div className="mt-5 h-px w-36 overflow-hidden bg-white/10"><div className="h-full w-1/2 animate-pulse bg-[#c9b17d]" /></div>
      </div>
    </div>
  );
}

const ROUTE_PAGES: Record<string, React.ComponentType> = {
  overview: Overview, character: Character, family: Family, relationships: Relationships,
  career: Career, magic: Magic, inventory: Inventory, map: WorldMap, kingdoms: Kingdoms,
  history: History, achievements: Achievements, settings: Settings,
};

function GameShell() {
  const { screen, game, route } = useGame();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", !!game?.settings.reducedMotion);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [game?.settings.reducedMotion, route, screen]);

  if (screen === "boot") return <BootScreen />;
  if (screen === "start") return <div className="min-h-screen"><StartScreen /><Toasts /></div>;
  if (screen === "creation" || !game) return <div className="min-h-screen"><Creation /><Toasts /></div>;
  const Page = ROUTE_PAGES[route] ?? Overview;

  return (
    <div className="min-h-screen">
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="min-h-screen lg:pl-[244px]">
        <TopBar onMenu={() => setNavOpen(true)} />
        <main className="mx-auto w-full max-w-[1460px] px-3 py-5 pb-20 sm:px-6 sm:py-6">
          <div key={route}>
            <Page />
          </div>
        </main>
      </div>
      <EventModal />
      <Toasts />
    </div>
  );
}

class GameErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f2ecdf] p-6">
          <div className="panel max-w-md p-6 text-center">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--line-dark)] text-[var(--rust)]"><IconForName name="AlertTriangle" size={22} /></span>
            <h1 className="heading-lg">A page has come loose.</h1>
            <p className="mt-2 text-[12px] leading-relaxed text-[var(--ink-soft)]">The chronicle encountered a problem it could not render. Your last autosave remains in the local archive. Reload the hall and continue from the title screen.</p>
            <button className="btn btn-forest mt-4" onClick={() => window.location.reload()}>Return to the title</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <GameErrorBoundary>
      <GameProvider>
        <GameShell />
      </GameProvider>
    </GameErrorBoundary>
  );
}
