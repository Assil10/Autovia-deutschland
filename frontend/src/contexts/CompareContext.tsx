import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "autovia_compare";
const MAX_ITEMS = 3;

interface CompareContextValue {
  ids: string[];
  count: number;
  has: (id: string) => boolean;
  add: (id: string) => { ok: boolean; reason?: string };
  remove: (id: string) => void;
  clear: () => void;
  isFull: boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

function loadIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string").slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(loadIds);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  }, [ids]);

  const add = useCallback(
    (id: string) => {
      let result: { ok: boolean; reason?: string } = { ok: true };
      setIds((current) => {
        if (current.includes(id)) {
          result = { ok: false, reason: "Dieses Fahrzeug ist bereits im Vergleich." };
          return current;
        }
        if (current.length >= MAX_ITEMS) {
          result = { ok: false, reason: "Es können maximal drei Fahrzeuge verglichen werden." };
          return current;
        }
        return [...current, id];
      });
      return result;
    },
    [],
  );

  const remove = useCallback((id: string) => {
    setIds((current) => current.filter((item) => item !== id));
  }, []);

  const clear = useCallback(() => setIds([]), []);

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      has: (id: string) => ids.includes(id),
      add,
      remove,
      clear,
      isFull: ids.length >= MAX_ITEMS,
    }),
    [ids, add, remove, clear],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) throw new Error("useCompare must be used inside CompareProvider");
  return context;
}
