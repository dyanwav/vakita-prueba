import { create } from "zustand";

interface ExchangeState {
  rates: {
    bcv: number;
    paralelo: number;
  };
  selectedType: "bcv" | "paralelo";
  loading: boolean;
  error: string | null;
  setSelectedType: (type: "bcv" | "paralelo") => void;
  fetchRates: () => Promise<void>;
  getSelectedRate: () => number;
  convertUsdToVes: (usd: number) => number;
  convertVesToUsd: (ves: number) => number;
}

export const useExchangeStore = create<ExchangeState>((set, get) => ({
  rates: {
    bcv: 0,
    paralelo: 0,
  },
  selectedType: "bcv",
  loading: false,
  error: null,

  setSelectedType: (type) => set({ selectedType: type }),

  fetchRates: async () => {
    set({ loading: true, error: null });
    try {
      const [oficialRes, paraleloRes] = await Promise.all([
        fetch("https://ve.dolarapi.com/v1/dolares/oficial"),
        fetch("https://ve.dolarapi.com/v1/dolares/paralelo"),
      ]);

      if (!oficialRes.ok || !paraleloRes.ok) {
        throw new Error("No se pudo obtener las tasas del servidor");
      }

      const oficialData = await oficialRes.json();
      const paraleloData = await paraleloRes.json();

      set({
        rates: {
          bcv: oficialData.promedio,
          paralelo: paraleloData.promedio,
        },
        loading: false,
      });
    } catch (err: any) {
      set({
        loading: false,
        error: err.message || "Error al obtener tasas de cambio",
        // Fallback realistic rates for Venezuela if offline/down
        rates: {
          bcv: get().rates.bcv || 36.50,
          paralelo: get().rates.paralelo || 42.00,
        }
      });
    }
  },

  getSelectedRate: () => {
    const { rates, selectedType } = get();
    // Fallback if rates haven't loaded yet
    const activeRate = rates[selectedType];
    return activeRate > 0 ? activeRate : (selectedType === "bcv" ? 36.50 : 42.00);
  },

  convertUsdToVes: (usd) => {
    const rate = get().getSelectedRate();
    return Math.round(usd * rate * 100) / 100;
  },

  convertVesToUsd: (ves) => {
    const rate = get().getSelectedRate();
    if (rate === 0) return 0;
    return Math.round((ves / rate) * 100) / 100;
  },
}));
