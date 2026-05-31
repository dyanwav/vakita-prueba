import React, { useEffect } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useExchangeStore } from "../store/useExchangeStore";
import { useVakitaStore } from "../store/useVakitaStore";
import { Coins, LogOut, User, Loader2, Sparkles, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export const Sidebar: React.FC = () => {
  const { user, signOut } = useAuthStore();
  const { rates, selectedType, setSelectedType, fetchRates, loading: rateLoading } = useExchangeStore();
  const { vakitas } = useVakitaStore();

  useEffect(() => {
    fetchRates();
  }, []);

  return (
    <div className="w-full flex flex-col gap-6 h-full text-left">
      {/* App Branding & User Profile card */}
      <Card className="glass-card p-5 rounded-3xl relative overflow-hidden flex flex-col gap-5 border-0 ring-0 bg-transparent">
        <CardContent className="p-0 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-brand-600 to-emerald-400 p-2.5 rounded-2xl shadow-lg shadow-brand-500/20">
              <Coins className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="font-black text-xl text-white tracking-tight">Vakita<span className="text-brand-500">.ve</span></span>
              <p className="text-[10px] text-gray-400 font-medium">Finanzas Colaborativas</p>
            </div>
          </div>

          <Separator className="bg-white/5" />

          {/* User Card */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 bg-brand-500/10 border border-brand-500/30">
                <AvatarFallback className="bg-brand-500/10 text-brand-400 font-bold text-sm">
                  {user?.username?.substring(0, 2).toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xs text-gray-400">Sesión activa</p>
                <h4 className="font-bold text-sm text-white">{user?.username}</h4>
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={() => signOut()}
              className="p-2.5 text-gray-400 hover:text-red-400 hover:bg-red-950/20 rounded-xl transition duration-200"
              title="Cerrar Sesión"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Exchange Rate Card */}
      <Card className="glass-card p-5 rounded-3xl relative overflow-hidden border-0 ring-0 bg-transparent">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <TrendingUp className="h-24 w-24 text-brand-500" />
        </div>
        
        <CardContent className="p-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400 animate-pulse" />
              <span className="text-xs font-bold text-gray-200 uppercase tracking-wider">
                Tasa del Dólar del Día
              </span>
            </div>
            {rateLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" />}
          </div>
          
          <div className="flex flex-col gap-3">
            <button
              onClick={() => setSelectedType("bcv")}
              className={`p-3.5 rounded-2xl border text-left transition duration-200 flex items-center justify-between ${
                selectedType === "bcv"
                  ? "bg-brand-500/10 border-brand-500/40 text-white shadow-lg shadow-brand-500/5"
                  : "bg-slate-950/40 border-transparent text-gray-400 hover:border-gray-800"
              }`}
            >
              <div>
                <div className="text-[10px] uppercase font-bold text-gray-400 mb-0.5">Oficial (BCV)</div>
                <div className="text-base font-black">
                  {rates.bcv ? `${rates.bcv.toFixed(2)}` : "36.50"}{" "}
                  <span className="text-xs font-normal text-gray-400">Bs</span>
                </div>
              </div>
              {selectedType === "bcv" && (
                <Badge className="text-[9px] bg-brand-500 text-white font-bold px-2 py-0.5 rounded-md">
                  ACTIVA
                </Badge>
              )}
            </button>

            <button
              onClick={() => setSelectedType("paralelo")}
              className={`p-3.5 rounded-2xl border text-left transition duration-200 flex items-center justify-between ${
                selectedType === "paralelo"
                  ? "bg-brand-500/10 border-brand-500/40 text-white shadow-lg shadow-brand-500/5"
                  : "bg-slate-950/40 border-transparent text-gray-400 hover:border-gray-800"
              }`}
            >
              <div>
                <div className="text-[10px] uppercase font-bold text-gray-400 mb-0.5">Paralelo</div>
                <div className="text-base font-black">
                  {rates.paralelo ? `${rates.paralelo.toFixed(2)}` : "42.00"}{" "}
                  <span className="text-xs font-normal text-gray-400">Bs</span>
                </div>
              </div>
              {selectedType === "paralelo" && (
                <Badge className="text-[9px] bg-brand-500 text-white font-bold px-2 py-0.5 rounded-md">
                  ACTIVA
                </Badge>
              )}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* App Stats / Info Banner */}
      <Card className="glass-card p-5 rounded-3xl mt-auto text-left relative overflow-hidden border-0 ring-0 bg-transparent">
        <CardContent className="p-0">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Tu actividad</h4>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white">{vakitas.length}</span>
            <span className="text-xs text-gray-400 font-medium">Vakitas activas</span>
          </div>
          <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
            Comparte los gastos de tu grupo y hazle seguimiento en tiempo real.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
