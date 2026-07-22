export type ResolutionMode = "auto" | "phone" | "tablet" | "wall";

export type DisplayProfile = {
  id: Exclude<ResolutionMode, "auto">;
  label: string;
  hint: string;
  minWidth: number;
  vitalScale: "compact" | "standard" | "large";
  showWaveforms: boolean;
  showHistory: boolean;
  columns: number;
};

export const DISPLAY_PROFILES: Record<Exclude<ResolutionMode, "auto">, DisplayProfile> = {
  phone: {
    id: "phone",
    label: "Phone",
    hint: "Compact bedside companion",
    minWidth: 0,
    vitalScale: "compact",
    showWaveforms: false,
    showHistory: false,
    columns: 2,
  },
  tablet: {
    id: "tablet",
    label: "Tablet",
    hint: "Nurse cart / rounding",
    minWidth: 640,
    vitalScale: "standard",
    showWaveforms: true,
    showHistory: true,
    columns: 3,
  },
  wall: {
    id: "wall",
    label: "Wall / TV",
    hint: "Replaces large bedside monitors",
    minWidth: 1100,
    vitalScale: "large",
    showWaveforms: true,
    showHistory: true,
    columns: 5,
  },
};

export function resolveProfile(
  mode: ResolutionMode,
  viewportWidth: number
): DisplayProfile {
  if (mode !== "auto") return DISPLAY_PROFILES[mode];
  if (viewportWidth >= DISPLAY_PROFILES.wall.minWidth) return DISPLAY_PROFILES.wall;
  if (viewportWidth >= DISPLAY_PROFILES.tablet.minWidth) return DISPLAY_PROFILES.tablet;
  return DISPLAY_PROFILES.phone;
}
