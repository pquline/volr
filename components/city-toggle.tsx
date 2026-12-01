"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { useTranslations } from "next-intl";
import * as React from "react";

const cities = ["marseille", "paris", "rennes"] as const;
const DEFAULT_CITY = "paris";
const STORAGE_KEY = "selectedCity";

interface CityContextValue {
  /** null until the saved city has been read from localStorage */
  city: string | null;
  setCity: (city: string) => void;
  isLoading: boolean;
}

const CityContext = React.createContext<CityContextValue | null>(null);

export function CityProvider({ children }: { children: React.ReactNode }) {
  const [city, setCityState] = React.useState<string | null>(null);

  React.useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const initial = saved && (cities as readonly string[]).includes(saved) ? saved : DEFAULT_CITY;
    localStorage.setItem(STORAGE_KEY, initial);
    setCityState(initial);
  }, []);

  const setCity = React.useCallback((next: string) => {
    localStorage.setItem(STORAGE_KEY, next);
    setCityState(next);
  }, []);

  const value = React.useMemo(
    () => ({ city, setCity, isLoading: city === null }),
    [city, setCity]
  );

  return <CityContext.Provider value={value}>{children}</CityContext.Provider>;
}

export const useCity = () => {
  const ctx = React.useContext(CityContext);
  if (!ctx) throw new Error("useCity must be used inside <CityProvider>");
  return ctx;
};

const CityToggle: React.FC = () => {
  const t = useTranslations();
  const { city, setCity } = useCity();

  return (
    <NativeSelect
      value={city || ""}
      onChange={(e) => setCity(e.target.value)}
      aria-label={t("city.select")}
      className="min-w-[110px] sm:min-w-[124px]"
    >
      <option value="" disabled hidden />
      {cities.map((c) => (
        <option key={c} value={c}>
          {t(`city.${c}`)}
        </option>
      ))}
    </NativeSelect>
  );
};

export default CityToggle;
