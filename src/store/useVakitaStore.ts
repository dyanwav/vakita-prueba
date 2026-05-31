import { create } from "zustand";
import { insforge } from "../lib/insforge";
import type { Profile, Vakita, Contribution } from "../lib/insforge";

interface VakitaState {
  vakitas: Vakita[];
  currentVakita: Vakita | null;
  members: Profile[];
  contributions: Contribution[];
  loading: boolean;
  error: string | null;
  
  fetchVakitas: (userId: string) => Promise<void>;
  fetchVakitaDetails: (vakitaId: string) => Promise<void>;
  createVakita: (
    name: string,
    description: string,
    creatorId: string,
    targetAmount?: number,
    endDate?: string
  ) => Promise<Vakita>;
  addMemberByName: (vakitaId: string, username: string) => Promise<boolean>;
  addMemberById: (vakitaId: string, userId: string) => Promise<boolean>;
  removeMember: (vakitaId: string, userId: string, currentUserId: string) => Promise<boolean>;
  
  addContribution: (
    vakitaId: string,
    userId: string,
    amountUsd: number,
    amountVes: number,
    rate: number,
    description: string,
    date?: string
  ) => Promise<boolean>;
  updateContribution: (
    contributionId: string,
    updates: Partial<Omit<Contribution, "id" | "vakita_id" | "user_id" | "created_at">>,
    currentUserId: string
  ) => Promise<boolean>;
  deleteContribution: (contributionId: string, currentUserId: string) => Promise<boolean>;
  
  updateVakita: (
    vakitaId: string,
    updates: Partial<Pick<Vakita, "name" | "description" | "target_amount" | "end_date">>,
    currentUserId: string
  ) => Promise<boolean>;

  calculateTotals: () => { totalUsd: number; totalVes: number };
  getFinancialStatus: () => {
    progressPercentage: number;
    suggestedContributions: {
      daily: number;
      weekly: number;
      monthly: number;
    };
  };
  clearError: () => void;
}

export const useVakitaStore = create<VakitaState>((set, get) => ({
  vakitas: [],
  currentVakita: null,
  members: [],
  contributions: [],
  loading: false,
  error: null,

  fetchVakitas: async (userId) => {
    set({ loading: true, error: null });
    try {
      // Fetch memberships
      const { data: memberships, error: memError } = await insforge
        .from("vakita_members")
        .select("*")
        .eq("user_id", userId);

      if (memError) throw memError;

      const vakitaIds = (memberships || []).map((m: any) => m.vakita_id);

      // Fetch vakitas created by user OR where user is a member
      const { data: createdVakitas, error: createError } = await insforge
        .from("vakitas")
        .select("*")
        .eq("creator_id", userId);

      if (createError) throw createError;

      let allVakitas = [...(createdVakitas || [])];

      // If user is a member of other vakitas, fetch them too
      const otherVakitaIds = vakitaIds.filter(id => !allVakitas.some(v => v.id === id));
      
      if (otherVakitaIds.length > 0) {
        for (const vId of otherVakitaIds) {
          const { data: vData } = await insforge.from("vakitas").select("*").eq("id", vId);
          if (vData && vData.length > 0) {
            allVakitas.push(vData[0]);
          }
        }
      }

      set({ vakitas: allVakitas, loading: false });
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al cargar vakitas" });
    }
  },

  fetchVakitaDetails: async (vakitaId) => {
    set({ loading: true, error: null });
    try {
      // 1. Fetch Vakita detail
      const { data: vData, error: vError } = await insforge.from("vakitas").select("*").eq("id", vakitaId);
      if (vError) throw vError;
      if (!vData || vData.length === 0) throw new Error("La vakita no existe");

      const currentVakita = vData[0] as Vakita;

      // 2. Fetch Contributions (do this before fetching members to extract unique contributor IDs)
      const { data: cData, error: cError } = await insforge
        .from("contributions")
        .select("*")
        .eq("vakita_id", vakitaId)
        .order("contribution_date", { ascending: false });

      if (cError) throw cError;

      // 3. Fetch Members (Profiles of both explicit members and anyone who has contributed)
      const { data: memberships, error: memError } = await insforge
        .from("vakita_members")
        .select("*")
        .eq("vakita_id", vakitaId);

      if (memError) throw memError;

      // Extract all unique user IDs
      const uniqueUserIds = new Set<string>();
      (memberships || []).forEach((m: any) => uniqueUserIds.add(m.user_id));
      (cData || []).forEach((c: any) => uniqueUserIds.add(c.user_id));

      const members: Profile[] = [];
      for (const userId of Array.from(uniqueUserIds)) {
        const { data: pData } = await insforge.from("profiles").select("*").eq("id", userId);
        if (pData && pData.length > 0) {
          members.push(pData[0] as Profile);
        }
      }

      set({
        currentVakita,
        members,
        contributions: (cData || []) as Contribution[],
        loading: false,
      });
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al cargar detalles de la vakita" });
    }
  },

  createVakita: async (name, description, creatorId, targetAmount, endDate) => {
    set({ loading: true, error: null });
    try {
      // Create Vakita
      const { data: newV, error: vError } = await insforge.from("vakitas").insert({
        name,
        description,
        creator_id: creatorId,
        target_amount: targetAmount,
        end_date: endDate,
      }).select().single();

      if (vError) throw vError;
      if (!newV) throw new Error("No se pudo obtener la vakita creada");
      const createdVakita = newV as Vakita;

      // Automatically add creator as first member
      const { error: mError } = await insforge.from("vakita_members").insert({
        vakita_id: createdVakita.id,
        user_id: creatorId,
      });

      if (mError) throw mError;

      // Refresh list
      const currentList = get().vakitas;
      set({
        vakitas: [...currentList, createdVakita],
        loading: false,
      });

      return createdVakita;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al crear la vakita" });
      throw err;
    }
  },

  addMemberByName: async (vakitaId, username) => {
    set({ loading: true, error: null });
    try {
      // Find profile by username
      const { data: profiles, error: pError } = await insforge
        .from("profiles")
        .select("*")
        .eq("username", username);

      if (pError) throw pError;
      if (!profiles || profiles.length === 0) {
        throw new Error("Usuario no encontrado");
      }

      const targetProfile = profiles[0] as Profile;

      // Check if already member
      const { data: existing } = await insforge
        .from("vakita_members")
        .select("*")
        .match({ vakita_id: vakitaId, user_id: targetProfile.id });

      if (existing && existing.length > 0) {
        throw new Error("El usuario ya es integrante de esta vakita");
      }

      // Insert member
      const { error: insertError } = await insforge.from("vakita_members").insert({
        vakita_id: vakitaId,
        user_id: targetProfile.id,
      });

      if (insertError) throw insertError;

      // Update state
      set({
        members: [...get().members, targetProfile],
        loading: false,
      });
      return true;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al agregar integrante" });
      return false;
    }
  },

  addMemberById: async (vakitaId, userId) => {
    set({ loading: true, error: null });
    try {
      // Find profile
      const { data: profiles, error: pError } = await insforge
        .from("profiles")
        .select("*")
        .eq("id", userId);

      if (pError) throw pError;
      if (!profiles || profiles.length === 0) {
        throw new Error("Usuario no encontrado");
      }

      const targetProfile = profiles[0] as Profile;

      // Check if already member
      const { data: existing } = await insforge
        .from("vakita_members")
        .select("*")
        .match({ vakita_id: vakitaId, user_id: userId });

      if (existing && existing.length > 0) {
        // Already a member, return true because the goal is achieved
        set({ loading: false });
        return true;
      }

      // Insert member
      const { error: insertError } = await insforge.from("vakita_members").insert({
        vakita_id: vakitaId,
        user_id: userId,
      });

      if (insertError) throw insertError;

      // Update state
      set({
        members: [...get().members, targetProfile],
        loading: false,
      });
      return true;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al unirse a la vakita" });
      return false;
    }
  },

  removeMember: async (vakitaId, userId, currentUserId) => {
    set({ loading: true, error: null });
    try {
      const { currentVakita } = get();
      if (!currentVakita) throw new Error("No hay vakita activa");

      // Verify admin permission
      if (currentVakita.creator_id !== currentUserId) {
        throw new Error("Solo el administrador de la vakita puede eliminar integrantes");
      }

      // Admin cannot remove themselves
      if (userId === currentUserId) {
        throw new Error("El administrador no puede eliminarse a sí mismo");
      }

      // Delete membership record
      const { error: deleteError } = await insforge
        .from("vakita_members")
        .delete()
        .match({ vakita_id: vakitaId, user_id: userId });

      if (deleteError) throw deleteError;

      // Update state
      set({
        members: get().members.filter(m => m.id !== userId),
        loading: false,
      });
      return true;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al eliminar integrante" });
      return false;
    }
  },

  addContribution: async (vakitaId, userId, amountUsd, amountVes, rate, description, date) => {
    set({ loading: true, error: null });
    try {
      const contributionDate = date || new Date().toISOString().split("T")[0];
      
      const { data: newC, error: insertError } = await insforge.from("contributions").insert({
        vakita_id: vakitaId,
        user_id: userId,
        amount_usd: amountUsd,
        amount_ves: amountVes,
        exchange_rate: rate,
        description,
        contribution_date: contributionDate,
      }).select().single();

      if (insertError) throw insertError;

      // Update local state contributions
      if (!newC) throw new Error("No se pudo obtener el aporte creado");
      const addedContribution = newC as Contribution;
      const updatedContributions = [addedContribution, ...get().contributions];
      
      // Sort by date descending
      updatedContributions.sort((a, b) => b.contribution_date.localeCompare(a.contribution_date));

      // Ensure the contributor's profile is in the local members array
      let updatedMembers = get().members;
      if (!updatedMembers.find(m => m.id === userId)) {
        const { data: pData } = await insforge.from("profiles").select("*").eq("id", userId);
        if (pData && pData.length > 0) {
          updatedMembers = [...updatedMembers, pData[0] as Profile];
        }
      }

      set({
        contributions: updatedContributions,
        members: updatedMembers,
        loading: false,
      });
      return true;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al registrar aporte" });
      return false;
    }
  },

  updateContribution: async (contributionId, updates, currentUserId) => {
    set({ loading: true, error: null });
    try {
      const { contributions } = get();
      const existing = contributions.find(c => c.id === contributionId);
      
      if (!existing) throw new Error("Aporte no encontrado");
      
      // Verify own contribution rule
      if (existing.user_id !== currentUserId) {
        throw new Error("No tienes permiso para editar este aporte");
      }

      // Perform update
      const { error: updateError } = await insforge
        .from("contributions")
        .update(updates)
        .eq("id", contributionId);

      if (updateError) throw updateError;

      // Update local state
      const nextContributions = contributions.map(c => {
        if (c.id === contributionId) {
          return { ...c, ...updates };
        }
        return c;
      });

      set({
        contributions: nextContributions,
        loading: false,
      });
      return true;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al actualizar aporte" });
      return false;
    }
  },

  deleteContribution: async (contributionId, currentUserId) => {
    set({ loading: true, error: null });
    try {
      const { contributions } = get();
      const existing = contributions.find(c => c.id === contributionId);

      if (!existing) throw new Error("Aporte no encontrado");

      // Verify own contribution rule
      if (existing.user_id !== currentUserId) {
        throw new Error("No tienes permiso para eliminar este aporte");
      }

      // Perform delete
      const { error: deleteError } = await insforge
        .from("contributions")
        .delete()
        .eq("id", contributionId);

      if (deleteError) throw deleteError;

      // Update state
      set({
        contributions: contributions.filter(c => c.id !== contributionId),
        loading: false,
      });
      return true;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al eliminar aporte" });
      return false;
    }
  },

  updateVakita: async (vakitaId, updates, currentUserId) => {
    set({ loading: true, error: null });
    try {
      const { currentVakita } = get();
      if (!currentVakita) throw new Error("No hay vakita activa");

      // Verify admin permission
      if (currentVakita.creator_id !== currentUserId) {
        throw new Error("Solo el administrador puede editar la vakita");
      }

      // Validate name is not empty if provided
      if (updates.name !== undefined && !updates.name.trim()) {
        throw new Error("El nombre de la vakita no puede estar vacío");
      }

      // Perform update in persistence
      const { error: updateError } = await insforge
        .from("vakitas")
        .update(updates)
        .eq("id", vakitaId);

      if (updateError) throw updateError;

      // Update local state
      const updatedVakita = { ...currentVakita, ...updates };
      set({
        currentVakita: updatedVakita,
        vakitas: get().vakitas.map(v =>
          v.id === vakitaId ? { ...v, ...updates } : v
        ),
        loading: false,
      });
      return true;
    } catch (err: any) {
      set({ loading: false, error: err.message || "Error al actualizar la vakita" });
      return false;
    }
  },

  calculateTotals: () => {
    const { contributions } = get();
    return contributions.reduce(
      (acc, c) => {
        acc.totalUsd += Number(c.amount_usd);
        acc.totalVes += Number(c.amount_ves);
        return acc;
      },
      { totalUsd: 0, totalVes: 0 }
    );
  },

  getFinancialStatus: () => {
    const { currentVakita, contributions, members } = get();
    if (!currentVakita) {
      return {
        progressPercentage: 0,
        suggestedContributions: { daily: 0, weekly: 0, monthly: 0 },
      };
    }

    const targetAmount = currentVakita.target_amount || 0;
    const endDate = currentVakita.end_date;

    const totalUsd = contributions.reduce((sum, c) => sum + Number(c.amount_usd), 0);

    let progressPercentage = 0;
    if (targetAmount > 0) {
      progressPercentage = (totalUsd / targetAmount) * 100;
    }

    let daily = 0;
    let weekly = 0;
    let monthly = 0;

    const remainingAmount = targetAmount - totalUsd;
    const numMembers = members.length;

    if (targetAmount > 0 && endDate && numMembers > 0 && remainingAmount > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [year, monthVal, dayVal] = endDate.split("-").map(Number);
      const targetDate = new Date(year, monthVal - 1, dayVal);
      targetDate.setHours(0, 0, 0, 0);

      const diffTime = targetDate.getTime() - today.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 0) {
        daily = remainingAmount / numMembers / diffDays;
        weekly = remainingAmount / numMembers / (diffDays / 7);
        monthly = remainingAmount / numMembers / (diffDays / 30);
      }
    }

    return {
      progressPercentage,
      suggestedContributions: { daily, weekly, monthly },
    };
  },

  clearError: () => set({ error: null }),
}));
