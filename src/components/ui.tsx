import React from "react";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle, ArrowLeft, ArrowRight, Award, Baby, Backpack, BadgeCheck, Book, BookOpen,
  Briefcase, Building, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  Circle, CircleDot, Clock, Coins, Compass, Crown, Diamond, Dice5, Download, Droplets, Eye,
  Feather, Flag, Flame, FlaskConical, Gem, Ghost, GitBranch, Heart, HeartHandshake,
  HeartPulse, Home, Hourglass, Info, Lamp, Landmark, Leaf, Lock, Mail, Map, Menu,
  MessageCircle, Moon, MoonStar, Mountain, Pencil, Plus, RefreshCw, Save, Scale, Scroll,
  ScrollText, Search, Settings, Shield, ShieldCheck, Shirt, Skull, SlidersHorizontal,
  Sparkles, Sprout, Star, Sun, Sword, Swords, Target, Trash2, TreePine, Trees, TrendingUp,
  Trophy, Upload, UserRound, Users, Volume2, VolumeX, Wallet, Wand2, Waves, Wheat, Wind, X,
  Castle, Send, Inbox, CircleHelp, ZoomIn, ZoomOut, Play, Pause, AlertCircle, CircleCheck,
  Sparkle,
} from "lucide-react";
import type { Kingdom } from "../game/types";

const ICONS: Record<string, LucideIcon> = {
  AlertTriangle, ArrowLeft, ArrowRight, Award, Baby, Backpack, Badge: BadgeCheck, BadgeCheck,
  Book, BookOpen, Briefcase, Building, CalendarDays, Check, ChevronDown, ChevronLeft,
  ChevronRight, Circle, CircleDot, Clock, Coins, Compass, Crown, Diamond, Dice5, Download,
  Droplets, Eye, Feather, Flag, Flame, Flask: FlaskConical, FlaskConical, Gem, Ghost, GitBranch,
  Heart, HeartHandshake, HeartPulse, Home, Hourglass, Info, Lamp, Landmark, Leaf, Lock, Mail,
  Map, Menu, MessageCircle, Moon, MoonStar, Mountain, Pencil, Plus, RefreshCw, Save, Scale,
  Scroll, ScrollText, Search, Settings, Shield, ShieldCheck, Shirt, Skull, SlidersHorizontal,
  Sparkles, Sprout, Star, Sun, Sword, Swords, Target, Trash2, TreePine, Trees, TrendingUp,
  Trophy, Upload, UserRound, Users, Volume2, VolumeX, Wallet, Wand2, Waves, Wheat, Wind, X,
  Castle, Send, Inbox, CircleHelp, ZoomIn, ZoomOut, Play, Pause, AlertCircle, CircleCheck,
  Sparkle, Antlers: TreePine, HourglassAlt: Hourglass, Staff: Wand2, Science: FlaskConical,
};

export function IconForName({ name, size = 16, className = "", strokeWidth = 1.8 }: {
  name: string; size?: number; className?: string; strokeWidth?: number;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}

export function KingdomFlag({ kingdom, size = 34 }: { kingdom: Kingdom; size?: number }) {
  return (
    <span
      className="flag-shield"
      style={{
        width: size, height: size * 1.16,
        background: `linear-gradient(135deg, ${kingdom.color} 0%, ${kingdom.color} 58%, ${kingdom.ink} 58%, ${kingdom.ink} 100%)`,
        border: "1px solid rgba(40,35,25,0.16)",
        boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.16)",
      }}
      title={`${kingdom.name}`}
    >
      <IconForName name={kingdom.emblem} size={size * 0.44} className="text-white/90" strokeWidth={2} />
    </span>
  );
}

export function PageHeader({ eyebrow, title, description, actions, ornament }: {
  eyebrow: string; title: string; description?: string; actions?: React.ReactNode; ornament?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between page-enter">
      <div>
        <div className="mb-1.5 flex items-center gap-2">
          <span className="eyebrow">{eyebrow}</span>
          <span className="ornament text-[11px]">{ornament ?? "✦"}</span>
        </div>
        <h1 className="heading-xl text-[var(--ink)]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl font-serif text-[15px] italic leading-snug text-[var(--ink-soft)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, action, icon }: {
  eyebrow?: string; title: string; action?: React.ReactNode; icon?: string;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon && <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--line)] bg-white/50 text-[var(--gold-deep)]"><IconForName name={icon} size={14} /></span>}
        <div>
          {eyebrow && <div className="label mb-0.5">{eyebrow}</div>}
          <h2 className="heading-md text-[var(--ink)]">{title}</h2>
        </div>
      </div>
      {action}
    </div>
  );
}

export function StatBar({ value, max = 100, variant = "gold", className = "" }: {
  value: number; max?: number; variant?: "gold" | "green" | "blue" | "rust"; className?: string;
}) {
  const width = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`stat-track ${className}`}>
      <div className={`stat-fill ${variant === "green" ? "stat-fill-green" : variant === "blue" ? "stat-fill-blue" : variant === "rust" ? "stat-fill-rust" : ""}`} style={{ width: `${width}%` }} />
    </div>
  );
}

export function AttributeRow({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div title={hint}>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[11px] font-medium text-[var(--ink-soft)]">{label}</span>
        <span className="font-serif text-[15px] font-semibold text-[var(--ink)]">{value}</span>
      </div>
      <StatBar value={value} />
    </div>
  );
}

export function Pill({ children, tone = "neutral", className = "" }: {
  children: React.ReactNode; tone?: "neutral" | "gold" | "dark" | "forest" | "rust"; className?: string;
}) {
  const cls = tone === "gold" ? "chip-gold" : tone === "dark" ? "chip-dark" : tone === "forest" ? "chip-forest" : "";
  return <span className={`chip ${cls} ${className}`}>{children}</span>;
}

export function Modal({ open, onClose, children, labelledBy }: {
  open: boolean; onClose: () => void; children: React.ReactNode; labelledBy?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previous; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      {children}
    </div>
  );
}

export function EmptyState({ icon = "BookOpen", title, children }: { icon?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] bg-white/50 text-[var(--gold-deep)]"><IconForName name={icon} size={19} /></span>
      <p className="font-serif text-[19px] font-semibold text-[var(--ink-soft)]">{title}</p>
      {children && <div className="mx-auto mt-1.5 max-w-md text-[12px] leading-relaxed">{children}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, active, onChange }: {
  tabs: { id: T; label: string; count?: number }[]; active: T; onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-[var(--line)] pb-2">
      {tabs.map((tab) => (
        <button key={tab.id} className={`tab-pill ${active === tab.id ? "active" : ""}`} onClick={() => onChange(tab.id)}>
          {tab.label}{tab.count !== undefined ? ` · ${tab.count}` : ""}
        </button>
      ))}
    </div>
  );
}

export function KeyValue({ label, value, icon }: { label: string; value: React.ReactNode; icon?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-faint)]">{icon && <IconForName name={icon} size={12} />}{label}</span>
      <span className="text-right text-[12px] font-medium text-[var(--ink)]">{value}</span>
    </div>
  );
}

export function SmallAvatar({ race, gender, seedKey, socialClass, size = 30 }: {
  race: import("../game/types").RaceId; gender: import("../game/types").Gender; seedKey: string;
  socialClass?: import("../game/types").SocialClass; size?: number;
}) {
  const PixelPortrait = React.useMemo(() => React.lazy(() => import("./PixelPortrait")), []);
  return (
    <React.Suspense fallback={<span className="inline-block rounded-full bg-[var(--forest)]" style={{ width: size, height: size }} />}>
      <PixelPortrait race={race} gender={gender} seedKey={seedKey} socialClass={socialClass} size={size} frame={false} />
    </React.Suspense>
  );
}

export function Money({ copper, compact = false }: { copper: number; compact?: boolean }) {
  const gold = Math.floor(copper / 10000);
  const silver = Math.floor((copper % 10000) / 1000);
  const cop = copper % 1000;
  return (
    <span className="inline-flex items-baseline gap-1.5 tabular-nums">
      {gold > 0 && <><span className="font-serif text-[16px] font-semibold">{gold.toLocaleString()}</span><span className="label !text-[8px]">gold</span></>}
      {(silver > 0 || gold === 0) && <><span className="font-serif text-[16px] font-semibold">{silver}</span><span className="label !text-[8px]">silver</span></>}
      {!compact && <span className="text-[10px] text-[var(--ink-faint)]">{cop}c</span>}
    </span>
  );
}

export function ProgressRing({ value, size = 54, stroke = 3, label }: { value: number; size?: number; stroke?: number; label?: string }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(60,55,40,0.1)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#b7985b" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />
      </svg>
      <span className="absolute font-serif text-[14px] font-semibold">{label ?? `${Math.round(value)}%`}</span>
    </div>
  );
}

export const LucideIcons = {
  Crown, Sun, Moon, Sparkles, Heart, Shield, Coins, Compass, ScrollText, Flame, Leaf, Waves,
  Search, Settings, Plus, X, Check, Clock, Wallet, Users, Map, Library: BookOpen,
};
