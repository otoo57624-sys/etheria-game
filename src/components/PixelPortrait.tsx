import { useMemo } from "react";
import type { Gender, RaceId, SocialClass } from "../game/types";
import { raceById } from "../game/content/races";

interface Props {
  race: RaceId;
  gender: Gender;
  seedKey?: string;
  socialClass?: SocialClass;
  size?: number;
  className?: string;
  frame?: boolean;
}

function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return Math.abs(value);
}

const BACKDROPS = ["#21372f", "#24313a", "#312b2c", "#26302a", "#2c2b38", "#203033"];

export default function PixelPortrait({
  race, gender, seedKey = "etheria", socialClass, size = 64, className = "", frame = true,
}: Props) {
  const raceData = raceById(race);
  const art = useMemo(() => {
    const h = hash(`${seedKey}-${race}-${gender}`);
    const skin = raceData.skin[h % raceData.skin.length];
    const hair = raceData.hair[(h >> 3) % raceData.hair.length];
    const eye = raceData.eye[(h >> 5) % raceData.eye.length];
    const backdrop = BACKDROPS[(h >> 7) % BACKDROPS.length];
    const style = h % 4;
    const feminine = gender === "Woman";
    const celestial = race === "celestial";
    const dwarf = race === "dwarf";
    const dragon = race === "dragonkin";
    const demon = race === "demon";
    const beast = race === "beastfolk";
    const ancient = race === "ancient";
    const noble = socialClass === "Noble" || socialClass === "Royal";
    const eyeGlow = ["celestial", "ancient", "demon", "dragonkin"].includes(race);
    const accessory = (h >> 9) % 3;
    return { h, skin, hair, eye, backdrop, style, feminine, celestial, dwarf, dragon, demon, beast, ancient, noble, eyeGlow, accessory };
  }, [race, gender, seedKey, socialClass, raceData]);

  const { skin, hair, eye, backdrop, style, feminine, celestial, dwarf, dragon, demon, beast, ancient, noble, eyeGlow, accessory } = art;
  const skinShade = shade(skin, -18);
  const hairShade = shade(hair, -22);
  const cloth = noble ? "#34483d" : "#3c3c34";
  const clothLight = noble ? "#c4a96c" : "#8d8267";

  return (
    <span
      className={`${frame ? "portrait-frame" : ""} ${className}`}
      style={{ width: size, height: size, display: "inline-block" }}
      aria-hidden="true"
    >
      <span className="portrait-inner block h-full w-full">
        <svg viewBox="0 0 32 32" width="100%" height="100%" shapeRendering="crispEdges" className="pixelated">
          <defs>
            <linearGradient id={`bg-${race}-${art.h}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={backdrop} />
              <stop offset="100%" stopColor={shade(backdrop, -14)} />
            </linearGradient>
          </defs>
          <rect width="32" height="32" fill={`url(#bg-${race}-${art.h})`} />
          {/* atmospheric backdrop pixels */}
          <rect x="3" y="5" width="1" height="1" fill="#d8c698" opacity="0.5" />
          <rect x="26" y="7" width="1" height="1" fill="#d8c698" opacity="0.35" />
          <rect x="6" y="12" width="1" height="1" fill="#d8c698" opacity="0.28" />
          <rect x="24" y="16" width="1" height="1" fill="#d8c698" opacity="0.3" />
          <rect x="22" y="29" width="10" height="3" fill="#000" opacity="0.16" />
          {celestial && <ellipse cx="16" cy="6" rx="7" ry="1" fill="#e7d39d" opacity="0.55" />}
          {/* shoulders / clothing */}
          <rect x="7" y="25" width="18" height="7" fill={cloth} />
          <rect x="10" y="26" width="12" height="6" fill={shade(cloth, 12)} />
          <rect x="14" y="25" width="4" height="7" fill={clothLight} opacity="0.8" />
          <rect x="5" y="28" width="4" height="4" fill={cloth} />
          <rect x="23" y="28" width="4" height="4" fill={cloth} />
          <rect x="15" y="26" width="2" height="2" fill={noble ? "#d2b779" : "#a99b7d"} />
          {accessory === 0 && <rect x="22" y="29" width="2" height="2" fill="#c5a564" />}
          {/* neck */}
          <rect x="14" y="21" width="4" height="4" fill={skinShade} />
          <rect x="14" y="21" width="4" height="1" fill={shade(skin, -30)} />
          {/* ears */}
          {beast ? (
            <>
              <polygon points="9,7 9,2 13,6" fill={hair} />
              <polygon points="23,7 23,2 19,6" fill={hair} />
              <polygon points="10,6 10,3 12,6" fill={shade(hair, 22)} />
              <polygon points="22,6 22,3 20,6" fill={shade(hair, 22)} />
            </>
          ) : (
            <>
              <rect x="8" y="13" width="3" height="5" fill={skinShade} />
              <rect x="21" y="13" width="3" height="5" fill={skinShade} />
              {["high_elf", "wood_elf", "dark_elf", "orc"].includes(race) && (
                <>
                  <polygon points="8,13 8,9 10,13" fill={skin} />
                  <polygon points="24,13 24,9 22,13" fill={skin} />
                </>
              )}
              {dwarf && (
                <>
                  <rect x="8" y="14" width="2" height="3" fill={skinShade} />
                  <rect x="22" y="14" width="2" height="3" fill={skinShade} />
                </>
              )}
              {accessory === 2 && <rect x="23" y="17" width="1" height="3" fill="#d4b677" />}
            </>
          )}
          {/* head */}
          <rect x="11" y="7" width="10" height="2" fill={skin} />
          <rect x="10" y="9" width="12" height="9" fill={skin} />
          <rect x="11" y="18" width="10" height="4" fill={skin} />
          <rect x="12" y="22" width="8" height="1" fill={skin} />
          <rect x="10" y="17" width="1" height="4" fill={skinShade} />
          <rect x="21" y="17" width="1" height="4" fill={skinShade} />
          <rect x="11" y="21" width="10" height="1" fill={skinShade} opacity="0.55" />
          {/* hair */}
          <rect x="10" y="5" width="12" height="3" fill={hair} />
          <rect x="9" y="7" width="2" height={feminine ? 10 : 6} fill={hair} />
          <rect x="22" y="7" width="2" height={feminine ? 10 : 6} fill={hairShade} />
          <rect x="12" y="4" width="9" height="2" fill={hair} />
          {style === 1 && <rect x="16" y="1" width="3" height="3" fill={hair} />}
          {style === 2 && <rect x="13" y="7" width="7" height="1" fill={hair} />}
          {feminine && style >= 2 && <><rect x="9" y="16" width="2" height="6" fill={hair} /><rect x="22" y="16" width="2" height="6" fill={hairShade} /></>}
          {beast && <rect x="11" y="9" width="10" height="2" fill={hair} opacity="0.65" />}
          {/* brows & eyes */}
          <rect x="12" y="12" width="3" height="1" fill={hairShade} />
          <rect x="18" y="12" width="3" height="1" fill={hairShade} />
          <rect x="13" y="14" width="2" height="2" fill={eyeGlow ? eye : "#f4eee2"} />
          <rect x="18" y="14" width="2" height="2" fill={eyeGlow ? eye : "#f4eee2"} />
          <rect x="14" y="14" width="1" height="2" fill={eyeGlow ? shade(eye, -30) : "#303d37"} />
          <rect x="18" y="14" width="1" height="2" fill={eyeGlow ? shade(eye, -30) : "#303d37"} />
          {eyeGlow && <><rect x="12" y="14" width="1" height="1" fill={eye} opacity="0.5" /><rect x="19" y="14" width="1" height="1" fill={eye} opacity="0.5" /></>}
          <rect x="15" y="17" width="2" height="1" fill={shade(skin, -32)} opacity="0.75" />
          <rect x="14" y="19" width="4" height="1" fill={shade(skin, -40)} />
          {/* race details */}
          {dragon && (
            <>
              <polygon points="10,6 7,1 12,4" fill="#b97d4b" />
              <polygon points="22,6 25,1 20,4" fill="#9e6641" />
              <rect x="9" y="17" width="2" height="1" fill="#c39468" />
              <rect x="22" y="18" width="1" height="1" fill="#c39468" />
              <rect x="13" y="16" width="6" height="1" fill={shade(skin, -18)} opacity="0.7" />
            </>
          )}
          {demon && (
            <>
              <polygon points="10,6 8,1 12,3" fill="#2b2324" />
              <polygon points="22,6 24,1 20,3" fill="#2b2324" />
              <rect x="23" y="21" width="2" height="2" fill={shade(skin, -25)} />
            </>
          )}
          {ancient && (
            <>
              <rect x="12" y="10" width="8" height="1" fill="#e6d6a8" opacity="0.65" />
              <rect x="22" y="19" width="2" height="1" fill="#d8c182" />
              <rect x="23" y="20" width="1" height="2" fill="#d8c182" />
            </>
          )}
          {dwarf && (
            <>
              <rect x="10" y="19" width="12" height="3" fill={hair} />
              <rect x="11" y="22" width="10" height="3" fill={hair} />
              <rect x="13" y="25" width="6" height="3" fill={hairShade} />
              <rect x="15" y="19" width="2" height="1" fill={shade(skin, -38)} />
            </>
          )}
          {race === "orc" && (
            <>
              <rect x="12" y="20" width="1" height="2" fill="#e9ddc0" />
              <rect x="19" y="20" width="1" height="2" fill="#e9ddc0" />
              <rect x="9" y="16" width="1" height="3" fill={shade(skin, 12)} opacity="0.7" />
            </>
          )}
          {beast && <rect x="10" y="20" width="12" height="2" fill={hair} opacity="0.5" />}
          {celestial && (
            <>
              <rect x="10" y="8" width="1" height="1" fill="#f3e5ad" />
              <rect x="21" y="9" width="1" height="1" fill="#f3e5ad" />
              <rect x="23" y="25" width="2" height="1" fill="#d8c28c" />
            </>
          )}
          {noble && (
            <>
              <rect x="11" y="8" width="10" height="1" fill="#d3b576" />
              <rect x="15" y="6" width="2" height="2" fill="#e3ca8e" />
            </>
          )}
          {race === "dark_elf" && <rect x="22" y="15" width="1" height="2" fill="#c7b4c9" />}
          {race === "halfling" && <rect x="9" y="10" width="2" height="3" fill={hair} />}
          {race === "wood_elf" && style === 3 && <rect x="9" y="9" width="1" height="2" fill="#7a8f54" />}
        </svg>
      </span>
    </span>
  );
}

function shade(hex: string, amount: number): string {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
