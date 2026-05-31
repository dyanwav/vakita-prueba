import { describe, it, expect, beforeEach, vi } from "vitest";
import { useVakitaStore } from "../useVakitaStore";
import { insforge } from "../../lib/insforge";

// Mock insforge SDK
vi.mock("../../lib/insforge", () => {
  const mockDb: Record<string, any[]> = {
    profiles: [],
    vakitas: [],
    vakita_members: [],
    contributions: [],
  };

  const getStorage = (table: string) => mockDb[table] || [];
  const setStorage = (table: string, data: any[]) => {
    mockDb[table] = data;
  };

  const query = (table: string) => {
    let filtered = [...getStorage(table)];
    const chain = {
      data: filtered,
      error: null as any,
      select: () => chain,
      eq: (col: string, val: any) => {
        chain.data = chain.data.filter(item => item[col] === val);
        return chain;
      },
      match: (obj: Record<string, any>) => {
        chain.data = chain.data.filter(item => {
          for (const key in obj) {
            if (item[key] !== obj[key]) return false;
          }
          return true;
        });
        return chain;
      },
      order: (col: string, { ascending = true } = {}) => {
        chain.data.sort((a, b) => {
          if (a[col] < b[col]) return ascending ? -1 : 1;
          if (a[col] > b[col]) return ascending ? 1 : -1;
          return 0;
        });
        return chain;
      },
      insert: (row: any) => {
        let isSelectCalled = false;
        let isSingleCalled = false;
        
        const builder = {
          select: () => { isSelectCalled = true; return builder; },
          single: () => { isSingleCalled = true; return builder; },
          then: (resolve: any, reject: any) => {
            try {
              const items = getStorage(table);
              const uniqueId = `mock-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
              const newRow = { id: row.id || uniqueId, created_at: new Date().toISOString(), ...row };
              items.push(newRow);
              setStorage(table, items);
              resolve({ data: isSingleCalled ? newRow : [newRow], error: null });
            } catch (err) {
              reject(err);
            }
          }
        };
        return builder;
      },
      update: (updates: any) => {
        const builder = {
          eq: (col: string, val: any) => { chain.eq(col, val); return builder; },
          match: (obj: Record<string, any>) => { chain.match(obj); return builder; },
          then: (resolve: any, reject: any) => {
            try {
              const items = getStorage(table);
              const idsToUpdate = chain.data.map(d => d.id);
              const updated = items.map(item => {
                if (idsToUpdate.includes(item.id)) {
                  return { ...item, ...updates };
                }
                return item;
              });
              setStorage(table, updated);
              resolve({ data: updates, error: null });
            } catch (err) {
              reject(err);
            }
          }
        };
        return builder;
      },
      delete: () => {
        const builder = {
          eq: (col: string, val: any) => { chain.eq(col, val); return builder; },
          match: (obj: Record<string, any>) => { chain.match(obj); return builder; },
          then: (resolve: any, reject: any) => {
            try {
              const items = getStorage(table);
              const idsToRemove = chain.data.map(d => d.id);
              const remaining = items.filter(item => !idsToRemove.includes(item.id));
              setStorage(table, remaining);
              resolve({ error: null });
            } catch (err) {
              reject(err);
            }
          }
        };
        return builder;
      }
    };
    return chain;
  };

  return {
    insforge: {
      from: vi.fn((table) => query(table)),
      resetMockDb: () => {
        mockDb.profiles = [];
        mockDb.vakitas = [];
        mockDb.vakita_members = [];
        mockDb.contributions = [];
      }
    },
    isMockMode: true,
  };
});

const resetStore = () => {
  useVakitaStore.setState({
    vakitas: [],
    currentVakita: null,
    members: [],
    contributions: [],
    loading: false,
    error: null,
  });
};

describe("useVakitaStore", () => {
  beforeEach(() => {
    resetStore();
    (insforge as any).resetMockDb?.();
    vi.restoreAllMocks();
  });

  it("should have correct initial state", () => {
    const state = useVakitaStore.getState();
    expect(state.vakitas).toEqual([]);
    expect(state.currentVakita).toBeNull();
    expect(state.members).toEqual([]);
    expect(state.contributions).toEqual([]);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should create a vakita and automatically add the creator as member", async () => {
    const creatorId = "user-123";
    
    // Stub profile search
    const mockProfile = { id: creatorId, username: "admin", email: "admin@example.com" };
    
    // Populate mock profiles
    await insforge.from("profiles").insert(mockProfile);

    // Call store action
    const vakita = await useVakitaStore.getState().createVakita("Parrilla 2026", "Vakita para comprar carne", creatorId);

    expect(vakita).toBeDefined();
    expect(vakita.name).toBe("Parrilla 2026");
    expect(vakita.creator_id).toBe(creatorId);

    // Check that creator is added as a member in the database
    const dbMembers = await insforge.from("vakita_members").select("*").eq("vakita_id", vakita.id);
    expect(dbMembers.data.length).toBe(1);
    expect(dbMembers.data[0].user_id).toBe(creatorId);
  });

  it("should fetch vakita details, including members and contributions", async () => {
    const creatorId = "user-123";
    const friendId = "user-456";
    
    const profile1 = { id: creatorId, username: "admin", email: "admin@example.com" };
    const profile2 = { id: friendId, username: "amigo", email: "amigo@example.com" };
    await insforge.from("profiles").insert(profile1);
    await insforge.from("profiles").insert(profile2);

    const v = await useVakitaStore.getState().createVakita("Test Vakita", "", creatorId);
    
    // Add friend as member
    await insforge.from("vakita_members").insert({ vakita_id: v.id, user_id: friendId });

    // Add contributions
    await insforge.from("contributions").insert({
      vakita_id: v.id,
      user_id: creatorId,
      amount_usd: 10,
      amount_ves: 365,
      exchange_rate: 36.5,
      description: "Aporte Admin",
      contribution_date: "2026-05-30",
    });

    await insforge.from("contributions").insert({
      vakita_id: v.id,
      user_id: friendId,
      amount_usd: 15,
      amount_ves: 547.5,
      exchange_rate: 36.5,
      description: "Aporte Amigo",
      contribution_date: "2026-05-30",
    });

    // Fetch details in store
    await useVakitaStore.getState().fetchVakitaDetails(v.id);

    const state = useVakitaStore.getState();
    expect(state.currentVakita).toEqual(v);
    expect(state.members.length).toBe(2);
    expect(state.contributions.length).toBe(2);
    
    // Check totals calculation helper in store
    const totals = useVakitaStore.getState().calculateTotals();
    expect(totals.totalUsd).toBe(25);
    expect(totals.totalVes).toBe(912.5);
  });

  it("should enforce contribution editing and deletion permissions", async () => {
    const creatorId = "user-123";
    const friendId = "user-456";

    // Set mock data
    const c1 = {
      id: "contrib-1",
      vakita_id: "v-1",
      user_id: creatorId,
      amount_usd: 10,
      amount_ves: 365,
      exchange_rate: 36.5,
      description: "Admin contribution",
      contribution_date: "2026-05-30",
    };
    await insforge.from("contributions").insert(c1);

    // Set state
    useVakitaStore.setState({
      currentVakita: { id: "v-1", name: "Vakita", description: "", creator_id: creatorId, created_at: "" },
      contributions: [c1],
    });

    // Non-owner trying to update c1 should fail
    const result1 = await useVakitaStore.getState().updateContribution("contrib-1", { amount_usd: 20 }, friendId);
    expect(result1).toBe(false);
    expect(useVakitaStore.getState().error).toContain("No tienes permiso");

    // Owner updating c1 should succeed
    const result2 = await useVakitaStore.getState().updateContribution("contrib-1", { amount_usd: 20, amount_ves: 730 }, creatorId);
    expect(result2).toBe(true);
    
    // Check that it updated in state
    expect(useVakitaStore.getState().contributions[0].amount_usd).toBe(20);

    // Non-owner deleting c1 should fail
    const result3 = await useVakitaStore.getState().deleteContribution("contrib-1", friendId);
    expect(result3).toBe(false);

    // Owner deleting c1 should succeed
    const result4 = await useVakitaStore.getState().deleteContribution("contrib-1", creatorId);
    expect(result4).toBe(true);
    expect(useVakitaStore.getState().contributions.length).toBe(0);
  });

  it("should enforce member removal permissions (creator/admin only)", async () => {
    const creatorId = "user-123";
    const friendId = "user-456";
    const otherId = "user-789";

    // Set state
    useVakitaStore.setState({
      currentVakita: { id: "v-1", name: "Vakita", description: "", creator_id: creatorId, created_at: "" },
      members: [
        { id: creatorId, username: "admin", email: "admin@example.com", created_at: "" },
        { id: friendId, username: "friend", email: "friend@example.com", created_at: "" }
      ]
    });

    // Add to mock DB members table
    await insforge.from("vakita_members").insert({ id: "mem-1", vakita_id: "v-1", user_id: creatorId });
    await insforge.from("vakita_members").insert({ id: "mem-2", vakita_id: "v-1", user_id: friendId });

    // Non-admin trying to remove a member should fail
    const result1 = await useVakitaStore.getState().removeMember("v-1", friendId, otherId);
    expect(result1).toBe(false);
    expect(useVakitaStore.getState().error).toContain("Solo el administrador");

    // Admin removing friend should succeed
    const result2 = await useVakitaStore.getState().removeMember("v-1", friendId, creatorId);
    expect(result2).toBe(true);
    expect(useVakitaStore.getState().members.length).toBe(1);
    expect(useVakitaStore.getState().members[0].id).toBe(creatorId);
  });

  const formatDate = (date: Date): string => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  it("should support financial goals and deadlines during vakita creation", async () => {
    const creatorId = "user-123";
    const targetAmount = 500;
    const endDate = "2026-12-31";

    const v = await useVakitaStore.getState().createVakita(
      "Meta Ahorro",
      "Vakita con meta",
      creatorId,
      targetAmount,
      endDate
    );

    expect(v.target_amount).toBe(targetAmount);
    expect(v.end_date).toBe(endDate);

    const dbVakita = await insforge.from("vakitas").select("*").eq("id", v.id);
    expect(dbVakita.data[0].target_amount).toBe(targetAmount);
    expect(dbVakita.data[0].end_date).toBe(endDate);
  });

  it("should return empty financial status if no current vakita is loaded", () => {
    const status = useVakitaStore.getState().getFinancialStatus();
    expect(status.progressPercentage).toBe(0);
    expect(status.suggestedContributions).toEqual({ daily: 0, weekly: 0, monthly: 0 });
  });

  it("should calculate correct progress percentage and contribution suggestions", async () => {
    const creatorId = "user-123";
    const friendId = "user-456";

    // Creamos una fecha límite a 10 días a partir de hoy local
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    const endDateStr = formatDate(futureDate);

    // Simulamos que la vakita tiene meta de 100 USD
    useVakitaStore.setState({
      currentVakita: {
        id: "v-goal",
        name: "Vakita con Meta",
        description: "",
        creator_id: creatorId,
        created_at: new Date().toISOString(),
        target_amount: 100,
        end_date: endDateStr
      },
      members: [
        { id: creatorId, username: "admin", email: "admin@example.com", created_at: "" },
        { id: friendId, username: "friend", email: "friend@example.com", created_at: "" }
      ],
      contributions: []
    });

    // 0 aportes, meta de 100 USD, 2 integrantes, 10 días restantes
    // Aporte diario sugerido por integrante: 100 / 2 / 10 = 5
    // Aporte semanal sugerido por integrante: 100 / 2 / (10 / 7) = 35
    // Aporte mensual sugerido por integrante: 100 / 2 / (10 / 30) = 150
    let status = useVakitaStore.getState().getFinancialStatus();
    expect(status.progressPercentage).toBe(0);
    expect(status.suggestedContributions.daily).toBe(5);
    expect(status.suggestedContributions.weekly).toBe(35);
    expect(status.suggestedContributions.monthly).toBe(150);

    // Agregamos una contribución de 40 USD
    useVakitaStore.setState({
      contributions: [
        {
          id: "c-1",
          vakita_id: "v-goal",
          user_id: creatorId,
          amount_usd: 40,
          amount_ves: 1460,
          exchange_rate: 36.5,
          description: "Aporte",
          contribution_date: formatDate(new Date()),
          created_at: new Date().toISOString()
        }
      ]
    });

    // Con aporte de 40 USD, restante es 60 USD.
    // Progreso = 40%
    // Aporte diario sugerido por integrante: 60 / 2 / 10 = 3
    // Aporte semanal sugerido por integrante: 60 / 2 / (10 / 7) = 21
    // Aporte mensual sugerido por integrante: 60 / 2 / (10 / 30) = 90
    status = useVakitaStore.getState().getFinancialStatus();
    expect(status.progressPercentage).toBe(40);
    expect(status.suggestedContributions.daily).toBe(3);
    expect(status.suggestedContributions.weekly).toBe(21);
    expect(status.suggestedContributions.monthly).toBe(90);
  });

  it("should return 0 suggested contributions if deadline has passed or is today", () => {
    const creatorId = "user-123";

    // Caso A: Fecha límite es hoy
    const todayStr = formatDate(new Date());
    useVakitaStore.setState({
      currentVakita: {
        id: "v-goal",
        name: "Vakita Hoy",
        description: "",
        creator_id: creatorId,
        created_at: new Date().toISOString(),
        target_amount: 100,
        end_date: todayStr
      },
      members: [
        { id: creatorId, username: "admin", email: "admin@example.com", created_at: "" }
      ],
      contributions: []
    });

    let status = useVakitaStore.getState().getFinancialStatus();
    expect(status.suggestedContributions).toEqual({ daily: 0, weekly: 0, monthly: 0 });

    // Caso B: Fecha límite ya pasó (ayer)
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 1);
    const pastStr = formatDate(pastDate);

    useVakitaStore.setState({
      currentVakita: {
        id: "v-goal",
        name: "Vakita Pasada",
        description: "",
        creator_id: creatorId,
        created_at: new Date().toISOString(),
        target_amount: 100,
        end_date: pastStr
      }
    });

    status = useVakitaStore.getState().getFinancialStatus();
    expect(status.suggestedContributions).toEqual({ daily: 0, weekly: 0, monthly: 0 });
  });

  it("should return 0 suggestions if goal is already met or exceeded", () => {
    const creatorId = "user-123";
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 10);
    const endDateStr = formatDate(futureDate);

    useVakitaStore.setState({
      currentVakita: {
        id: "v-goal",
        name: "Vakita Lograda",
        description: "",
        creator_id: creatorId,
        created_at: new Date().toISOString(),
        target_amount: 100,
        end_date: endDateStr
      },
      members: [
        { id: creatorId, username: "admin", email: "admin@example.com", created_at: "" }
      ],
      contributions: [
        {
          id: "c-1",
          vakita_id: "v-goal",
          user_id: creatorId,
          amount_usd: 120, // superó la meta de 100
          amount_ves: 4380,
          exchange_rate: 36.5,
          description: "Super aporte",
          contribution_date: formatDate(new Date()),
          created_at: new Date().toISOString()
        }
      ]
    });

    const status = useVakitaStore.getState().getFinancialStatus();
    expect(status.progressPercentage).toBe(120);
    expect(status.suggestedContributions).toEqual({ daily: 0, weekly: 0, monthly: 0 });
  });

  it("should ensure the contributor profile is added to members when adding a contribution", async () => {
    const creatorId = "user-123";
    const contributorId = "user-456"; // Not currently in members
    
    // Seed profile in DB using the mock's insert method
    await insforge.from("profiles").insert({
      id: contributorId,
      username: "nuevo_aportador",
      email: "nuevo@example.com",
      created_at: new Date().toISOString()
    }).select().single();

    useVakitaStore.setState({
      currentVakita: {
        id: "v-test",
        name: "Test Vakita",
        description: "",
        creator_id: creatorId,
        created_at: new Date().toISOString(),
        target_amount: 100,
        end_date: formatDate(new Date())
      },
      members: [
        { id: creatorId, username: "admin", email: "admin@example.com", created_at: "" }
      ],
      contributions: []
    });

    const success = await useVakitaStore.getState().addContribution(
      "v-test",
      contributorId,
      10,
      365,
      36.5,
      "Aporte sorpresa",
      formatDate(new Date())
    );

    expect(success).toBe(true);
    const { members } = useVakitaStore.getState();
    const newMember = members.find(m => m.id === contributorId);
    expect(newMember).toBeDefined();
    expect(newMember?.username).toBe("nuevo_aportador");
  });
});
