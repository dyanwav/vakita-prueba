import { describe, it, expect, beforeEach, vi } from "vitest";
import { useExchangeStore } from "../useExchangeStore";

// Reset store state helper
const resetStore = () => {
  useExchangeStore.setState({
    rates: { bcv: 0, paralelo: 0 },
    selectedType: "bcv",
    loading: false,
    error: null,
  });
};

describe("useExchangeStore", () => {
  beforeEach(() => {
    resetStore();
    vi.restoreAllMocks();
  });

  it("should have correct initial state", () => {
    const state = useExchangeStore.getState();
    expect(state.rates).toEqual({ bcv: 0, paralelo: 0 });
    expect(state.selectedType).toBe("bcv");
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should toggle the selected rate type", () => {
    const store = useExchangeStore.getState();
    expect(store.selectedType).toBe("bcv");

    useExchangeStore.getState().setSelectedType("paralelo");
    expect(useExchangeStore.getState().selectedType).toBe("paralelo");

    useExchangeStore.getState().setSelectedType("bcv");
    expect(useExchangeStore.getState().selectedType).toBe("bcv");
  });

  it("should fetch rates successfully and set loading/data states", async () => {
    // Mock the global fetch
    const mockFetch = vi.spyOn(global, "fetch");
    
    mockFetch.mockImplementation(async (url) => {
      if (url.toString().includes("oficial")) {
        return {
          ok: true,
          json: async () => ({ promedio: 36.50 }),
        } as Response;
      }
      if (url.toString().includes("paralelo")) {
        return {
          ok: true,
          json: async () => ({ promedio: 42.00 }),
        } as Response;
      }
      return { ok: false } as Response;
    });

    await useExchangeStore.getState().fetchRates();

    const state = useExchangeStore.getState();
    expect(state.rates).toEqual({ bcv: 36.50, paralelo: 42.00 });
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("should handle fetch errors gracefully", async () => {
    const mockFetch = vi.spyOn(global, "fetch").mockRejectedValue(new Error("API Error"));

    await useExchangeStore.getState().fetchRates();

    const state = useExchangeStore.getState();
    expect(state.loading).toBe(false);
    expect(state.error).toContain("API Error");
  });

  it("should perform correct conversions based on selected rate", () => {
    // Manually inject rates
    useExchangeStore.setState({
      rates: { bcv: 40.00, paralelo: 50.00 },
      selectedType: "bcv"
    });

    const store = useExchangeStore.getState();
    
    // BCV conversions (40.00)
    expect(store.getSelectedRate()).toBe(40.00);
    expect(store.convertUsdToVes(10)).toBe(400);
    expect(store.convertVesToUsd(400)).toBe(10);

    // Parallel conversions (50.00)
    useExchangeStore.setState({ selectedType: "paralelo" });
    const updatedStore = useExchangeStore.getState();
    
    expect(updatedStore.getSelectedRate()).toBe(50.00);
    expect(updatedStore.convertUsdToVes(10)).toBe(500);
    expect(updatedStore.convertVesToUsd(500)).toBe(10);
  });
});
