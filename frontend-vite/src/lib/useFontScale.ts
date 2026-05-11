import { useEffect, useState } from "react";

const STORAGE_KEY = "site_font_scale";
const MIN_SCALE = 0.95;
const MAX_SCALE = 1.3;
const STEP = 0.1;
const DEFAULT_SCALE = 1;

function clamp(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

export function useFontScale() {
  const [fontScale, setFontScale] = useState(() => {
    if (typeof window === "undefined") {
      return DEFAULT_SCALE;
    }

    const stored = Number(window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_SCALE);

    return Number.isFinite(stored) ? clamp(stored) : DEFAULT_SCALE;
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, String(fontScale));
  }, [fontScale]);

  return {
    fontScale,
    increaseFont() {
      setFontScale((current) => clamp(Number((current + STEP).toFixed(2))));
    },
    decreaseFont() {
      setFontScale((current) => clamp(Number((current - STEP).toFixed(2))));
    },
    resetFont() {
      setFontScale(DEFAULT_SCALE);
    },
    canIncreaseFont: fontScale < MAX_SCALE,
    canDecreaseFont: fontScale > MIN_SCALE,
    isDefaultFont: fontScale === DEFAULT_SCALE,
  };
}
