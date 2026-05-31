import { describe, it, expect, beforeEach, vi } from "vitest";
import { useAuthStore } from "../useAuthStore";
import { insforge } from "../../lib/insforge";

// Mock the insforge wrapper client
vi.mock("../../lib/insforge", () => {
  return {
    insforge: {
      auth: {
        signUp: vi.fn(),
        signInWithPassword: vi.fn(),
        getCurrentUser: vi.fn(),
        signOut: vi.fn(),
      },
    },
    isMockMode: true,
  };
});

const resetStore = () => {
  useAuthStore.setState({
    user: null,
    loading: false,
    error: null,
  });
};

describe("useAuthStore", () => {
  beforeEach(() => {
    resetStore();
    vi.restoreAllMocks();
  });

  it("should have correct initial state", () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should handle signup successfully", async () => {
    const mockUser = { id: "123", email: "test@example.com", username: "tester", created_at: "2026-05-30" };
    vi.mocked(insforge.auth.signUp).mockResolvedValue({ data: mockUser, error: null });

    await useAuthStore.getState().signUp("test@example.com", "password123", "tester");

    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(insforge.auth.signUp).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password123",
      options: { data: { username: "tester" } },
    });
  });

  it("should handle signup errors", async () => {
    const mockError = new Error("User exists");
    vi.mocked(insforge.auth.signUp).mockResolvedValue({ data: null, error: mockError });

    await useAuthStore.getState().signUp("test@example.com", "password123", "tester");

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.loading).toBe(false);
    expect(state.error).toBe("User exists");
  });

  it("should handle login successfully", async () => {
    const mockUser = { id: "123", email: "test@example.com", username: "tester", created_at: "2026-05-30" };
    vi.mocked(insforge.auth.signInWithPassword).mockResolvedValue({ data: mockUser, error: null });

    await useAuthStore.getState().signIn("test@example.com", "password123");

    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(insforge.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "password123",
    });
  });

  it("should handle login errors", async () => {
    const mockError = new Error("Invalid credentials");
    vi.mocked(insforge.auth.signInWithPassword).mockResolvedValue({ data: null, error: mockError });

    await useAuthStore.getState().signIn("test@example.com", "password123");

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.loading).toBe(false);
    expect(state.error).toBe("Invalid credentials");
  });

  it("should check session and restore active user", async () => {
    const mockUser = { id: "123", email: "test@example.com", username: "tester", created_at: "2026-05-30" };
    vi.mocked(insforge.auth.getCurrentUser).mockResolvedValue({ data: mockUser, error: null });

    await useAuthStore.getState().checkSession();

    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.loading).toBe(false);
  });

  it("should handle signout successfully", async () => {
    useAuthStore.setState({ user: { id: "123", email: "test@example.com", username: "tester", created_at: "2026-05-30" } });
    vi.mocked(insforge.auth.signOut).mockResolvedValue({ error: null });

    await useAuthStore.getState().signOut();

    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(insforge.auth.signOut).toHaveBeenCalled();
  });
});
