import { createClient } from "@insforge/sdk";

// Detect if environment variables are set. If not, use local mock mode.
const insforgeUrl = import.meta.env?.VITE_INSFORGE_URL;
const insforgeAnonKey = import.meta.env?.VITE_INSFORGE_ANON_KEY;

export const isMockMode = !insforgeUrl || !insforgeAnonKey || insforgeUrl === "placeholder" || insforgeUrl.includes("your-project");

// Standard interfaces for TypeScript
export interface Profile {
  id: string;
  username: string;
  email: string;
  created_at: string;
}

export interface Vakita {
  id: string;
  name: string;
  description: string;
  creator_id: string;
  created_at: string;
  target_amount?: number;
  end_date?: string;
}

export interface VakitaMember {
  id: string;
  vakita_id: string;
  user_id: string;
  joined_at: string;
}

export interface Contribution {
  id: string;
  vakita_id: string;
  user_id: string;
  amount_usd: number;
  amount_ves: number;
  exchange_rate: number;
  description: string;
  contribution_date: string;
  created_at: string;
}

// Fallback UUID generator (crypto.randomUUID is only available in secure HTTPS contexts or localhost)
export const generateUUID = (): string => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    try {
      return crypto.randomUUID();
    } catch (e) {
      // fallback
    }
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// In-Memory/LocalStorage Local Database fallback
class LocalMockDatabase {
  private getStorage<T>(key: string): T[] {
    try {
      const data = localStorage.getItem(`vakita_mock_${key}`);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  private setStorage<T>(key: string, data: T[]): void {
    try {
      localStorage.setItem(`vakita_mock_${key}`, JSON.stringify(data));
    } catch (e) {
      // ignore storage blocks
    }
  }

  // Active Session
  getCurrentUser() {
    try {
      const session = localStorage.getItem("vakita_mock_session");
      if (!session) return { data: null, error: null };
      const user = JSON.parse(session);
      return { data: user, error: null };
    } catch (e) {
      return { data: null, error: null };
    }
  }

  setCurrentUser(user: any) {
    try {
      if (user) {
        localStorage.setItem("vakita_mock_session", JSON.stringify(user));
      } else {
        localStorage.removeItem("vakita_mock_session");
      }
    } catch (e) {
      // ignore storage blocks
    }
  }

  // Auth Operations
  async signUp(email: string, password: string, username: string) {
    const users = this.getStorage<Profile>("profiles");
    
    // Check if user already exists
    if (users.some(u => u.email === email)) {
      return { data: null, error: new Error("El correo ya está registrado") };
    }
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return { data: null, error: new Error("El nombre de usuario ya está registrado") };
    }

    const newUser: Profile = {
      id: generateUUID(),
      username,
      email,
      created_at: new Date().toISOString()
    };

    users.push(newUser);
    this.setStorage("profiles", users);

    // Auto sign in
    this.setCurrentUser(newUser);
    return { data: newUser, error: null };
  }

  async signInWithPassword(email: string) {
    const users = this.getStorage<Profile>("profiles");
    const user = users.find(u => u.email === email);
    
    if (!user) {
      return { data: null, error: new Error("Usuario o contraseña incorrectos") };
    }

    this.setCurrentUser(user);
    return { data: user, error: null };
  }

  signOut() {
    this.setCurrentUser(null);
    return { error: null };
  }

  // CRUD Simulation
  query(table: string) {
    const items = this.getStorage<any>(table);
    let filtered = [...items];

    const chain = {
      data: filtered,
      error: null as any,
      
      select(fields?: string) {
        return chain;
      },
      
      eq(column: string, value: any) {
        if (chain.error) return chain;
        chain.data = chain.data.filter(item => item[column] === value);
        return chain;
      },
      
      match(obj: Record<string, any>) {
        if (chain.error) return chain;
        chain.data = chain.data.filter(item => {
          for (const key in obj) {
            if (item[key] !== obj[key]) return false;
          }
          return true;
        });
        return chain;
      },
      
      order(column: string, { ascending = true } = {}) {
        if (chain.error) return chain;
        chain.data.sort((a, b) => {
          const valA = a[column];
          const valB = b[column];
          if (valA < valB) return ascending ? -1 : 1;
          if (valA > valB) return ascending ? 1 : -1;
          return 0;
        });
        return chain;
      },

      insert: (rowOrRows: any) => {
        let isSelectCalled = false;
        let isSingleCalled = false;
        const rows = Array.isArray(rowOrRows) ? rowOrRows : [rowOrRows];
        
        const builder = {
          select: () => { isSelectCalled = true; return builder; },
          single: () => { isSingleCalled = true; return builder; },
          then: (resolve: any, reject: any) => {
            try {
              const dbItems = this.getStorage<any>(table);
              const newRows = rows.map(r => ({
                id: r.id || generateUUID(),
                created_at: new Date().toISOString(),
                ...r
              }));
              dbItems.push(...newRows);
              this.setStorage(table, dbItems);
              
              let returnedData = null;
              if (isSelectCalled) {
                returnedData = isSingleCalled ? newRows[0] : newRows;
              } else {
                // To mimic Postgrest default behavior, insert returns data array in our mock
                // actually in Postgrest it's null, but we'll return array for safety if single is not called.
                returnedData = Array.isArray(rowOrRows) ? newRows : newRows[0];
              }
              resolve({ data: returnedData, error: null });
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
              const dbItems = this.getStorage<any>(table);
              const nextDbItems = dbItems.map(item => {
                const isMatch = chain.data.some((d: any) => d.id === item.id);
                if (isMatch) return { ...item, ...updates };
                return item;
              });
              this.setStorage(table, nextDbItems);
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
              const dbItems = this.getStorage<any>(table);
              const idsToRemove = chain.data.map((d: any) => d.id);
              const nextDbItems = dbItems.filter(item => !idsToRemove.includes(item.id));
              this.setStorage(table, nextDbItems);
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
  }
}

const mockDb = new LocalMockDatabase();

// InsForge SDK Client / Mock Interface wrapper
class InsForgeClientWrapper {
  auth = {
    signUp: async ({ email, password, options }: any) => {
      if (isMockMode) {
        const username = options?.data?.username || email.split("@")[0];
        return mockDb.signUp(email, password, username);
      }
      try {
        const result = await realClient.auth.signUp({ email, password, options });
        if (result.error) return { data: null, error: result.error };
        
        // Also save profile on signUp success
        const username = options?.data?.username || email.split("@")[0];
        if (result.data?.user) {
          const profileData = {
            id: result.data.user.id,
            username,
            email,
          };
          await this.from("profiles").insert(profileData);
        }
        return result;
      } catch (err: any) {
        return { data: null, error: err };
      }
    },

    signInWithPassword: async ({ email, password }: any) => {
      if (isMockMode) {
        return mockDb.signInWithPassword(email);
      }
      try {
        const result = await realClient.auth.signInWithPassword({ email, password });
        if (result.error) return { data: null, error: result.error };
        
        // Fetch profile
        if (result.data?.user) {
          const { data: profile } = await this.from("profiles")
            .select("*")
            .eq("id", result.data.user.id);
          
          const profileUser = profile && profile.length > 0 ? profile[0] : null;
          return { data: profileUser || result.data.user, error: null };
        }
        return result;
      } catch (err: any) {
        return { data: null, error: err };
      }
    },

    signInWithOAuth: async ({ provider, redirectTo }: any) => {
      if (isMockMode) {
        // Return dummy redirect URL for mock mode
        return { data: { url: window.location.origin }, error: null };
      }
      try {
        const result = await realClient.auth.signInWithOAuth({
          provider,
          redirectTo: redirectTo || window.location.origin,
        });
        return result;
      } catch (err: any) {
        return { data: null, error: err };
      }
    },

    getCurrentUser: async () => {
      if (isMockMode) {
        return mockDb.getCurrentUser();
      }
      try {
        // Check if there is an OAuth callback code in URL
        const params = new URLSearchParams(window.location.search);
        const code = params.get("insforge_code");
        if (code) {
          // Clean the query parameters from URL so they don't persist
          const newUrl = window.location.pathname;
          window.history.replaceState({}, document.title, newUrl);

          const exchangeResult = await realClient.auth.exchangeOAuthCode(code);
          if (exchangeResult.error) {
            console.error("Error exchanging OAuth code:", exchangeResult.error);
          }
        }

        const result = await realClient.auth.getCurrentUser();
        if (result.error || !result.data?.user) {
          return { data: null, error: result.error };
        }
        // Fetch corresponding profile
        const { data: profile } = await this.from("profiles")
          .select("*")
          .eq("id", result.data.user.id);
        
        let profileUser = profile && profile.length > 0 ? profile[0] : null;

        // If user logged in via OAuth but profile doesn't exist, create it!
        if (!profileUser && result.data.user) {
          const email = result.data.user.email || "";
          const username = result.data.user.username || email.split("@")[0] || `user_${result.data.user.id.substring(0, 5)}`;
          const profileData = {
            id: result.data.user.id,
            username,
            email,
          };
          const insertRes = await this.from("profiles").insert(profileData);
          if (!insertRes.error) {
            profileUser = { ...profileData, created_at: new Date().toISOString() };
          }
        }

        return { data: profileUser || result.data.user, error: null };
      } catch (err: any) {
        return { data: null, error: err };
      }
    },

    signOut: async () => {
      if (isMockMode) {
        return mockDb.signOut();
      }
      return realClient.auth.signOut();
    }
  };

  from(table: string) {
    if (isMockMode) {
      return mockDb.query(table);
    }
    return realClient.database.from(table);
  }
}

// Instantiate real client conditionally
let realClient: any;
if (!isMockMode) {
  realClient = createClient({
    baseUrl: insforgeUrl,
    // anonKey: insforgeAnonKey // if supported by sdk client initiation
  });
}

export const insforge = new InsForgeClientWrapper();
