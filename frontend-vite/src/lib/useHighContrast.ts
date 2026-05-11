import { useEffect, useState } from "react";

const STORAGE_KEY = "site_high_contrast";

export function useHighContrast() {
  const [isHighContrast, setIsHighContrast] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.localStorage.getItem(STORAGE_KEY) === "true";
  });

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, String(isHighContrast));
  }, [isHighContrast]);

  return {
    isHighContrast,
    toggleHighContrast() {
      setIsHighContrast((current) => !current);
    },
  };
}
