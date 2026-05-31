import { useEffect, useState } from "react";
import { useAuthStore } from "./store/useAuthStore";
import { useVakitaStore } from "./store/useVakitaStore";
import { LoginScreen } from "./components/LoginScreen";
import { RegisterScreen } from "./components/RegisterScreen";
import { DashboardScreen } from "./components/DashboardScreen";
import { VakitaDetailScreen } from "./components/VakitaDetailScreen";
import { Sidebar } from "./components/Sidebar";
import { Coins, Loader2 } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";

type ScreenView = "login" | "register" | "dashboard" | "vakita-detail";

function App() {
  const { user, loading: authLoading, checkSession } = useAuthStore();
  const { addMemberById } = useVakitaStore();
  
  const [currentScreen, setCurrentScreen] = useState<ScreenView>("login");
  const [selectedVakitaId, setSelectedVakitaId] = useState<string | null>(null);
  const [pendingJoinId, setPendingJoinId] = useState<string | null>(null);
  const [appInitializing, setAppInitializing] = useState(true);

  // 1. Initial check for session and URL query params
  useEffect(() => {
    const initializeApp = async () => {
      // Check if user is logged in
      await checkSession();

      // Check if there is an invitation QR link parameter: ?join=VAKITA_ID
      const params = new URLSearchParams(window.location.search);
      const joinId = params.get("join");
      if (joinId) {
        setPendingJoinId(joinId);
      }
      
      setAppInitializing(false);
    };

    initializeApp();
  }, []);

  // 2. Route adjustments based on authentication state
  useEffect(() => {
    if (appInitializing) return;

    if (user) {
      // If we have a pending join from scanning a QR code
      if (pendingJoinId) {
        const joinVakita = async () => {
          const success = await addMemberById(pendingJoinId, user.id);
          if (success) {
            // Join succeeded, clear pending URL and go to details
            setSelectedVakitaId(pendingJoinId);
            setPendingJoinId(null);
            
            // Clean URL query parameter from browser history
            const newUrl = window.location.pathname;
            window.history.replaceState({}, document.title, newUrl);
            
            setCurrentScreen("vakita-detail");
          } else {
            // If it failed (invalid id, etc.), just go to dashboard
            setPendingJoinId(null);
            setCurrentScreen("dashboard");
          }
        };
        joinVakita();
      } else if (currentScreen === "login" || currentScreen === "register") {
        setCurrentScreen("dashboard");
      }
    } else {
      // Not logged in
      if (currentScreen !== "register") {
        setCurrentScreen("login");
      }
    }
  }, [user, appInitializing, pendingJoinId]);

  // Loading state representation
  if (appInitializing || authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="inline-flex items-center justify-center p-3 bg-gradient-to-tr from-brand-600 to-emerald-400 rounded-2xl mb-4 animate-pulse">
            <Coins className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Vakita.ve</h2>
          <div className="flex items-center justify-center gap-1.5 text-gray-400 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
            <span>Cargando aplicación...</span>
          </div>
        </div>
      </div>
    );
  }

  const navigateToVakita = (id: string) => {
    setSelectedVakitaId(id);
    setCurrentScreen("vakita-detail");
  };

  const handleBackToDashboard = () => {
    setSelectedVakitaId(null);
    setCurrentScreen("dashboard");
  };

  // Render centered Login or Register if not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center p-4 font-sans bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(34,197,94,0.12),rgba(255,255,255,0))]">
        <div className="w-full max-w-md">
          {currentScreen === "login" && (
            <LoginScreen onNavigateToRegister={() => setCurrentScreen("register")} />
          )}
          {currentScreen === "register" && (
            <RegisterScreen onNavigateToLogin={() => setCurrentScreen("login")} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#070b13] font-sans relative overflow-hidden bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(34,197,94,0.08),rgba(255,255,255,0))]">
      {/* DESKTOP LAYOUT (3 columns) */}
      <div className="hidden md:grid max-w-7xl mx-auto w-full px-6 py-6 grid-cols-12 gap-6 h-full pb-8">
        {/* Left Column: Sidebar with Profile & Exchange rates */}
        <aside className="col-span-12 lg:col-span-3 md:col-span-4 flex flex-col gap-6 overflow-y-auto custom-scrollbar pr-1 pb-6">
          <Sidebar />
        </aside>

        {/* Center Column: List of Vakitas */}
        <main className="col-span-12 lg:col-span-4 md:col-span-8 flex flex-col glass p-5 rounded-3xl overflow-y-auto custom-scrollbar pb-6">
          <DashboardScreen
            onSelectVakita={navigateToVakita}
            hideHeader={true}
            hideRates={true}
            isDesktopColumn={true}
          />
        </main>

        {/* Right Column: Active Vakita details or placeholder */}
        <section className="col-span-12 lg:col-span-5 md:col-span-12 flex flex-col glass p-5 rounded-3xl min-h-[500px] overflow-y-auto custom-scrollbar pb-6 relative">
          {selectedVakitaId ? (
            <VakitaDetailScreen
              vakitaId={selectedVakitaId}
              onBack={handleBackToDashboard}
              hideBackButton={true}
              isDesktopColumn={true}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400">
              <div className="inline-flex items-center justify-center p-4 bg-slate-900/60 border border-slate-800/80 rounded-3xl mb-4">
                <Coins className="h-8 w-8 text-brand-500 animate-pulse" />
              </div>
              <h3 className="text-white font-extrabold text-base mb-1.5">Tu Actividad</h3>
              <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
                Selecciona una vakita de la lista para ver su información, aportes e integrantes.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* MOBILE LAYOUT (1 column navigation flow) */}
      <div className="md:hidden w-full h-full flex flex-col overflow-y-auto custom-scrollbar">
        {currentScreen === "dashboard" && (
          <DashboardScreen onSelectVakita={navigateToVakita} />
        )}
        {currentScreen === "vakita-detail" && selectedVakitaId && (
          <VakitaDetailScreen
            vakitaId={selectedVakitaId}
            onBack={handleBackToDashboard}
          />
        )}
      </div>
      <Toaster />
    </div>
  );
}

export default App;
