"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
const Audience = createContext<[boolean, (brand: boolean) => void]>([
  false,
  () => {},
]);
export const useAudience = () => useContext(Audience);
export function AudienceChoice({ children }: { children: ReactNode }) {
  const [brand, set] = useState(false);
  useEffect(() => {
    const sync = () => {
      if (location.hash === "#brands" || location.hash === "#creators")
        set(location.hash === "#brands");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return <Audience.Provider value={[brand, set]}>{children}</Audience.Provider>;
}
