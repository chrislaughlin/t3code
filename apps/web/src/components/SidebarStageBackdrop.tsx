import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentIdentificationMode } from "@t3tools/contracts";
import { useId } from "react";

import { APP_STAGE_LABEL } from "../branding";
import { resolveServerBackedAppStageLabel } from "../branding.logic";
import { primaryServerConfigAtom } from "../state/server";

export type SidebarStageBackdropVariant = "nightly" | "dev";
export type EnvironmentIdentificationPillLabel = "Dev" | "Nightly";

const STAGE_BACKDROP_VIEW_BOX = "0 0 8192 96";

export function resolveSidebarStageBackdropVariant(
  stageLabel: string,
  mode: EnvironmentIdentificationMode = "artwork",
): SidebarStageBackdropVariant | null {
  if (mode === "nightly-artwork") return "nightly";
  if (mode === "dev-artwork") return "dev";
  if (mode !== "artwork") return null;
  const normalized = stageLabel.trim().toLowerCase();
  if (normalized === "nightly") return "nightly";
  if (normalized === "dev") return "dev";
  return null;
}

export function resolveEnvironmentIdentificationPillLabel(
  stageLabel: string,
): EnvironmentIdentificationPillLabel | null {
  const normalized = stageLabel.trim().toLowerCase();
  // oxlint-disable-next-line t3code/no-untranslated-copy -- release channel names
  if (normalized === "dev") return "Dev";
  // oxlint-disable-next-line t3code/no-untranslated-copy -- release channel names
  if (normalized === "nightly") return "Nightly";
  return null;
}

export function useEnvironmentStageLabel(): string {
  const primaryServerVersion =
    useAtomValue(primaryServerConfigAtom)?.environment.serverVersion ?? null;

  return resolveServerBackedAppStageLabel({
    primaryServerVersion,
    fallbackStageLabel: APP_STAGE_LABEL,
  });
}

export function useSidebarStageBackdropVariant(
  mode: EnvironmentIdentificationMode,
): SidebarStageBackdropVariant | null {
  return resolveSidebarStageBackdropVariant(useEnvironmentStageLabel(), mode);
}

export function SidebarStageBackdrop({ variant }: { variant: SidebarStageBackdropVariant }) {
  return (
    <div
      aria-hidden
      className="sidebar-stage-backdrop pointer-events-none absolute inset-x-0 top-0 z-0 h-20 select-none overflow-hidden"
    >
      <StageBackdropArt variant={variant} />
    </div>
  );
}

function StageBackdropArt({ variant }: { variant: SidebarStageBackdropVariant }) {
  return variant === "nightly" ? <NightlySkyArt /> : <DevSynthwaveArt />;
}

export function StageBackdropButtonArt({ variant }: { variant: SidebarStageBackdropVariant }) {
  return variant === "nightly" ? <NightlySkyArt compact /> : <DevSynthwaveArt compact />;
}

const NIGHTLY_STARS: ReadonlyArray<{
  cx: number;
  cy: number;
  r: number;
  opacity: number;
}> = [
  { cx: 14, cy: 10, r: 0.6, opacity: 0.85 },
  { cx: 38, cy: 22, r: 0.4, opacity: 0.55 },
  { cx: 58, cy: 8, r: 0.5, opacity: 0.7 },
  { cx: 84, cy: 16, r: 0.4, opacity: 0.5 },
  { cx: 104, cy: 7, r: 0.6, opacity: 0.8 },
  { cx: 126, cy: 20, r: 0.4, opacity: 0.55 },
  { cx: 148, cy: 11, r: 0.5, opacity: 0.7 },
  { cx: 170, cy: 24, r: 0.4, opacity: 0.5 },
  { cx: 192, cy: 9, r: 0.6, opacity: 0.8 },
  { cx: 214, cy: 18, r: 0.4, opacity: 0.55 },
  { cx: 236, cy: 8, r: 0.5, opacity: 0.7 },
  { cx: 258, cy: 20, r: 0.45, opacity: 0.6 },
  { cx: 278, cy: 11, r: 0.55, opacity: 0.75 },
  { cx: 26, cy: 34, r: 0.4, opacity: 0.45 },
  { cx: 118, cy: 34, r: 0.4, opacity: 0.45 },
  { cx: 202, cy: 32, r: 0.4, opacity: 0.5 },
  { cx: 268, cy: 34, r: 0.4, opacity: 0.45 },
];

const NIGHTLY_SPARKLES: ReadonlyArray<{ x: number; y: number }> = [
  { x: 70, y: 28 },
  { x: 160, y: 36 },
  { x: 246, y: 26 },
];

function NightlySkyArt({ compact = false }: { compact?: boolean }) {
  const idPrefix = useId().replaceAll(":", "");
  const skyId = `${idPrefix}-stage-night-sky`;
  const glowId = `${idPrefix}-stage-night-glow`;
  const cloudId = `${idPrefix}-stage-night-cloud`;
  const softId = `${idPrefix}-stage-night-soft`;
  const starsId = `${idPrefix}-stage-night-stars`;
  const glowsId = `${idPrefix}-stage-night-glows`;

  return (
    <svg
      data-stage-art="nightly"
      className="h-full w-full"
      fill="none"
      preserveAspectRatio="xMinYMin slice"
      viewBox={compact ? "96 0 8192 96" : STAGE_BACKDROP_VIEW_BOX}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient
          id={skyId}
          x1="24"
          y1="0"
          x2="264"
          y2="96"
          gradientUnits="userSpaceOnUse"
          spreadMethod="reflect"
        >
          <stop style={{ stopColor: "var(--stage-night-bottom)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--stage-night-mid)" }} />
          <stop offset="1" style={{ stopColor: "var(--stage-night-top)" }} />
        </linearGradient>
        <radialGradient
          id={glowId}
          cx="0"
          cy="0"
          r="1"
          gradientTransform="translate(216 18) rotate(137) scale(120 84)"
          gradientUnits="userSpaceOnUse"
        >
          <stop style={{ stopColor: "var(--stage-night-glow-highlight)" }} stopOpacity="0.4" />
          <stop
            offset="0.5"
            style={{ stopColor: "var(--stage-night-glow-secondary)" }}
            stopOpacity="0.16"
          />
          <stop offset="1" style={{ stopColor: "var(--stage-night-bottom)" }} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={cloudId} x1="0" y1="60" x2="288" y2="96" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--stage-night-highlight)" }} stopOpacity="0.5" />
          <stop
            offset="0.52"
            style={{ stopColor: "var(--stage-night-secondary)" }}
            stopOpacity="0.62"
          />
          <stop offset="1" style={{ stopColor: "var(--stage-night-tertiary)" }} stopOpacity="0.5" />
        </linearGradient>
        <filter id={softId} x="-24" y="-24" width="336" height="144" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <pattern id={starsId} width="288" height="96" patternUnits="userSpaceOnUse">
          <g style={{ fill: "var(--stage-night-line)" }}>
            {NIGHTLY_STARS.map((star) => (
              <circle
                key={`${star.cx}-${star.cy}`}
                cx={star.cx}
                cy={star.cy}
                r={star.r}
                fillOpacity={star.opacity}
              />
            ))}
          </g>
          <g
            style={{ stroke: "var(--stage-night-sparkle)" }}
            strokeLinecap="round"
            strokeOpacity="0.7"
            strokeWidth="0.6"
          >
            {NIGHTLY_SPARKLES.map((sparkle) => (
              <g key={`${sparkle.x}-${sparkle.y}`}>
                <path d={`M${sparkle.x - 1.5} ${sparkle.y}H${sparkle.x + 1.5}`} />
                <path d={`M${sparkle.x} ${sparkle.y - 1.5}V${sparkle.y + 1.5}`} />
              </g>
            ))}
          </g>
        </pattern>
        <pattern id={glowsId} width="640" height="96" patternUnits="userSpaceOnUse">
          <rect width="640" height="96" fill={`url(#${glowId})`} />
        </pattern>
      </defs>

      <rect width="100%" height="96" fill={`url(#${skyId})`} />
      <rect width="100%" height="96" fill={`url(#${glowsId})`} />
      <rect width="100%" height="96" fill={`url(#${starsId})`} />

      <g filter={`url(#${softId})`}>
        <path
          d="M-12 88C-12 74 0 63 14 63C18 50 30 41 44 41C58 41 70 49 74 62C79 57 86 54 94 54C110 54 123 66 124 82C132 83 138 88 141 96H-12V88Z"
          fill={`url(#${cloudId})`}
        />
      </g>
      <g filter={`url(#${softId})`}>
        <path
          d="M150 96C151 84 161 75 173 75C176 64 186 57 198 57C210 57 220 64 223 75C231 75 238 80 241 87C250 87 257 91 260 96H150Z"
          fill={`url(#${cloudId})`}
          fillOpacity="0.8"
        />
      </g>
    </svg>
  );
}

const SYNTHWAVE_STARS: ReadonlyArray<{
  cx: number;
  cy: number;
  r: number;
  opacity: number;
}> = [
  { cx: 18, cy: 10, r: 0.55, opacity: 0.8 },
  { cx: 46, cy: 22, r: 0.4, opacity: 0.5 },
  { cx: 72, cy: 8, r: 0.5, opacity: 0.7 },
  { cx: 112, cy: 16, r: 0.35, opacity: 0.45 },
  { cx: 148, cy: 6, r: 0.55, opacity: 0.75 },
  { cx: 188, cy: 20, r: 0.4, opacity: 0.55 },
  { cx: 236, cy: 9, r: 0.5, opacity: 0.65 },
  { cx: 278, cy: 18, r: 0.35, opacity: 0.5 },
  { cx: 318, cy: 7, r: 0.55, opacity: 0.8 },
  { cx: 360, cy: 21, r: 0.4, opacity: 0.5 },
];

const SYNTHWAVE_SPARKLES: ReadonlyArray<{ x: number; y: number }> = [
  { x: 96, y: 14 },
  { x: 214, y: 26 },
  { x: 340, y: 12 },
];

function DevSynthwaveArt({ compact = false }: { compact?: boolean }) {
  const idPrefix = useId().replaceAll(":", "");
  const skyId = `${idPrefix}-stage-sw-sky`;
  const sunId = `${idPrefix}-stage-sw-sun`;
  const sunGlowId = `${idPrefix}-stage-sw-sun-glow`;
  const horizonId = `${idPrefix}-stage-sw-horizon`;
  const floorId = `${idPrefix}-stage-sw-floor`;
  const magentaGlowId = `${idPrefix}-stage-sw-glow-magenta`;
  const cyanGlowId = `${idPrefix}-stage-sw-glow-cyan`;
  const starsId = `${idPrefix}-stage-sw-stars`;
  const sceneId = `${idPrefix}-stage-sw-scene`;
  const sunStripesId = `${idPrefix}-stage-sw-sun-stripes`;
  const sunClipId = `${idPrefix}-stage-sw-sun-clip`;

  return (
    <svg
      data-stage-art="synthwave"
      className="h-full w-full"
      fill="none"
      preserveAspectRatio="xMinYMin slice"
      viewBox={compact ? "64 0 8192 96" : STAGE_BACKDROP_VIEW_BOX}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--stage-art-top)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--stage-art-mid)" }} />
          <stop offset="1" style={{ stopColor: "var(--stage-art-bottom)" }} />
        </linearGradient>
        <linearGradient id={sunId} x1="192" y1="8" x2="192" y2="58" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--stage-art-highlight)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--stage-art-secondary)" }} />
          <stop offset="1" style={{ stopColor: "var(--stage-art-tertiary)" }} />
        </linearGradient>
        <radialGradient
          id={sunGlowId}
          cx="0"
          cy="0"
          r="1"
          gradientTransform="translate(192 42) scale(88 52)"
          gradientUnits="userSpaceOnUse"
        >
          <stop style={{ stopColor: "var(--stage-art-highlight)" }} stopOpacity="0.55" />
          <stop
            offset="0.45"
            style={{ stopColor: "var(--stage-art-secondary)" }}
            stopOpacity="0.22"
          />
          <stop offset="1" style={{ stopColor: "var(--stage-art-bottom)" }} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={horizonId} x1="0" y1="46" x2="0" y2="58" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--stage-art-celeste-highlight)" }} stopOpacity="0" />
          <stop
            offset="0.5"
            style={{ stopColor: "var(--stage-art-celeste-secondary)" }}
            stopOpacity="0.55"
          />
          <stop
            style={{ stopColor: "var(--stage-art-celeste-highlight)" }}
            stopOpacity="0"
            offset="1"
          />
        </linearGradient>
        <linearGradient id={floorId} x1="0" y1="54" x2="0" y2="96" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "var(--stage-art-bottom)" }} stopOpacity="0.2" />
          <stop offset="1" style={{ stopColor: "var(--stage-art-bottom)" }} stopOpacity="0.92" />
        </linearGradient>
        <radialGradient
          id={magentaGlowId}
          cx="0"
          cy="0"
          r="1"
          gradientTransform="translate(96 70) scale(120 48)"
          gradientUnits="userSpaceOnUse"
        >
          <stop style={{ stopColor: "var(--stage-art-violet-highlight)" }} stopOpacity="0.4" />
          <stop offset="1" style={{ stopColor: "var(--stage-art-bottom)" }} stopOpacity="0" />
        </radialGradient>
        <radialGradient
          id={cyanGlowId}
          cx="0"
          cy="0"
          r="1"
          gradientTransform="translate(300 68) scale(110 44)"
          gradientUnits="userSpaceOnUse"
        >
          <stop style={{ stopColor: "var(--stage-art-celeste-highlight)" }} stopOpacity="0.35" />
          <stop offset="1" style={{ stopColor: "var(--stage-art-bottom)" }} stopOpacity="0" />
        </radialGradient>
        <clipPath id={sunClipId}>
          <circle cx="192" cy="42" r="28" />
        </clipPath>
        <pattern id={sunStripesId} width="56" height="6" patternUnits="userSpaceOnUse">
          <rect
            width="56"
            height="3.2"
            style={{ fill: "var(--stage-art-bottom)" }}
            fillOpacity="0.55"
          />
        </pattern>
        <pattern id={starsId} width="384" height="96" patternUnits="userSpaceOnUse">
          <g style={{ fill: "var(--stage-art-line)" }}>
            {SYNTHWAVE_STARS.map((star) => (
              <circle
                key={`${star.cx}-${star.cy}`}
                cx={star.cx}
                cy={star.cy}
                r={star.r}
                fillOpacity={star.opacity}
              />
            ))}
          </g>
          <g
            style={{ stroke: "var(--stage-art-line)" }}
            strokeLinecap="round"
            strokeOpacity="0.75"
            strokeWidth="0.6"
          >
            {SYNTHWAVE_SPARKLES.map((sparkle) => (
              <g key={`${sparkle.x}-${sparkle.y}`}>
                <path d={`M${sparkle.x - 1.8} ${sparkle.y}H${sparkle.x + 1.8}`} />
                <path d={`M${sparkle.x} ${sparkle.y - 1.8}V${sparkle.y + 1.8}`} />
              </g>
            ))}
          </g>
        </pattern>
        <pattern id={sceneId} width="384" height="96" patternUnits="userSpaceOnUse">
          <rect width="384" height="96" fill={`url(#${sunGlowId})`} />
          <rect width="384" height="96" fill={`url(#${magentaGlowId})`} />
          <rect width="384" height="96" fill={`url(#${cyanGlowId})`} />
          <rect y="46" width="384" height="12" fill={`url(#${horizonId})`} />

          <g clipPath={`url(#${sunClipId})`}>
            <circle cx="192" cy="42" r="28" fill={`url(#${sunId})`} />
            <rect x="164" y="42" width="56" height="28" fill={`url(#${sunStripesId})`} />
          </g>

          <rect y="54" width="384" height="42" fill={`url(#${floorId})`} />

          <g
            style={{ stroke: "var(--stage-art-grid-line)" }}
            strokeLinecap="round"
            strokeOpacity="0.55"
            strokeWidth="0.7"
          >
            <path d="M0 56H384" strokeOpacity="0.75" />
            <path d="M0 62H384" strokeOpacity="0.45" />
            <path d="M0 70H384" strokeOpacity="0.4" />
            <path d="M0 80H384" strokeOpacity="0.35" />
            <path d="M0 92H384" strokeOpacity="0.3" />
            <path d="M192 56L48 96" strokeOpacity="0.5" />
            <path d="M192 56L96 96" strokeOpacity="0.45" />
            <path d="M192 56L144 96" strokeOpacity="0.4" />
            <path d="M192 56L240 96" strokeOpacity="0.4" />
            <path d="M192 56L288 96" strokeOpacity="0.45" />
            <path d="M192 56L336 96" strokeOpacity="0.5" />
            <path d="M192 56L0 88" strokeOpacity="0.28" />
            <path d="M192 56L384 88" strokeOpacity="0.28" />
          </g>
        </pattern>
      </defs>

      <rect width="100%" height="96" fill={`url(#${skyId})`} />
      <rect width="100%" height="96" fill={`url(#${starsId})`} />
      <rect width="100%" height="96" fill={`url(#${sceneId})`} />
    </svg>
  );
}
