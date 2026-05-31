import React, { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Coins, Lock, Mail, User, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

interface RegisterScreenProps {
  onNavigateToLogin: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ onNavigateToLogin }) => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { signUp, signInWithOAuth, loading, error, clearError } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !email || !password) return;
    
    // Simple username validation: alphanumeric only, no spaces
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      toast.error("El nombre de usuario solo puede contener letras, números y guiones bajos");
      return;
    }
    
    await signUp(email, password, username);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] px-4 w-full max-w-md mx-auto">
      <div className="text-center mb-8 animate-fade-in">
        <div className="inline-flex items-center justify-center p-3 bg-gradient-to-tr from-brand-600 to-emerald-400 rounded-2xl shadow-lg mb-4">
          <Coins className="h-8 w-8 text-white" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">
          Vakita<span className="text-brand-500">.ve</span>
        </h1>
        <p className="text-gray-400 text-sm">
          Crea tu cuenta y empieza a reunir con tus panas
        </p>
      </div>

      <Card className="glass-card w-full rounded-3xl border-none bg-transparent ring-0">
        <CardContent className="p-6">
          <h2 className="text-xl font-bold text-white mb-6 text-left">
            Crear Cuenta
          </h2>

          {error && (
            <Alert variant="destructive" className="mb-4 rounded-xl bg-red-950/50 border-red-500/30">
              <AlertDescription className="text-red-200 text-xs flex justify-between items-center">
                <span>{error}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearError}
                  className="h-5 w-5 text-red-200 hover:text-red-400 hover:bg-transparent"
                >
                  <X className="h-3 w-3" />
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <div>
              <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Nombre de Usuario
              </Label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <User className="h-4 w-4" />
                </span>
                <Input
                  type="text"
                  placeholder="ej: pedro_perez"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.trim())}
                  required
                  className="w-full pl-10 pr-4 py-3 h-auto rounded-2xl text-sm bg-white/5 border-white/10"
                />
              </div>
            </div>

            <div>
              <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Correo Electrónico
              </Label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Mail className="h-4 w-4" />
                </span>
                <Input
                  type="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-3 h-auto rounded-2xl text-sm bg-white/5 border-white/10"
                />
              </div>
            </div>

            <div>
              <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Contraseña
              </Label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Lock className="h-4 w-4" />
                </span>
                <Input
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full pl-10 pr-4 py-3 h-auto rounded-2xl text-sm bg-white/5 border-white/10"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 h-auto bg-gradient-to-r from-brand-600 to-emerald-500 text-white font-bold rounded-2xl transition duration-200 active:scale-95 shadow-lg shadow-brand-600/20 hover:shadow-brand-600/30 border-none"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : (
                "Registrarse"
              )}
            </Button>
          </form>

          <div className="relative my-6 flex items-center justify-center">
            <Separator className="absolute inset-x-0 bg-slate-800" />
            <span className="relative px-3 bg-[#0d1527] text-xs font-semibold text-gray-500 uppercase tracking-wider">
              O continuar con
            </span>
          </div>

          <Button
            variant="outline"
            onClick={() => signInWithOAuth("google")}
            disabled={loading}
            className="w-full py-3 h-auto bg-slate-900 border-slate-800 hover:border-slate-700 text-white font-semibold rounded-2xl transition duration-200 active:scale-95 gap-2 hover:bg-slate-800/80"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
              <g transform="matrix(1, 0, 0, 1, 0, 0)">
                <path d="M21.35,11.1H12v2.7h5.38C17.1,14.9,16,16,14.63,16.88L16.8,18.5c2.6-2.4,4.2-6,4.2-10.2A9.45,9.45,0,0,0,21.35,11.1Z" fill="#4285f4" />
                <path d="M12,20.5a8.21,8.21,0,0,0,5.7-2l-2.17-1.62a5.1,5.1,0,0,1-3.53.92,5.2,5.2,0,0,1-4.88-3.6H4.85v1.7A8.5,8.5,0,0,0,12,20.5Z" fill="#34a853" />
                <path d="M7.12,14.2a5.07,5.07,0,0,1,0-3.2V9.3H4.85a8.5,8.5,0,0,0,0,5.4Z" fill="#fbbc05" />
                <path d="M12,7.5a4.79,4.79,0,0,1,3.4,1.3l2.5-2.5A8.34,8.34,0,0,0,12,3.5,8.5,8.5,0,0,0,4.85,9.3L7.12,11A5.2,5.2,0,0,1,12,7.5Z" fill="#ea4335" />
              </g>
            </svg>
            Google
          </Button>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-400">
              ¿Ya tienes una cuenta?{" "}
              <button
                onClick={onNavigateToLogin}
                className="text-brand-500 hover:text-brand-400 font-bold transition"
              >
                Inicia sesión
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
