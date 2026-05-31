import React, { useEffect, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useVakitaStore } from "../store/useVakitaStore";
import { useExchangeStore } from "../store/useExchangeStore";
import { Coins, Plus, LogOut, ArrowRight, User, Loader2, Sparkles, TrendingUp, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface DashboardScreenProps {
  onSelectVakita: (id: string) => void;
  hideHeader?: boolean;
  hideRates?: boolean;
  isDesktopColumn?: boolean;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  onSelectVakita,
  hideHeader = false,
  hideRates = false,
  isDesktopColumn = false
}) => {
  const { user, signOut } = useAuthStore();
  const { vakitas, fetchVakitas, createVakita, loading: vakitaLoading, error: storeError, clearError } = useVakitaStore();
  const { rates, selectedType, setSelectedType, fetchRates, loading: rateLoading } = useExchangeStore();

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [endDate, setEndDate] = useState("");
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (user) {
      fetchVakitas(user.id);
    }
    fetchRates();
  }, [user]);

  const handleCreateVakita = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (!user) return;

    setCreating(true);
    setCreateError("");
    try {
      const parsedAmount = targetAmount ? parseFloat(targetAmount) : undefined;
      const newV = await createVakita(
        name,
        description,
        user.id,
        parsedAmount,
        endDate || undefined
      );
      setName("");
      setDescription("");
      setTargetAmount("");
      setEndDate("");
      setShowCreate(false);
      onSelectVakita(newV.id);
    } catch (err: any) {
      setCreateError(err.message || "Error al crear la vakita");
    } finally {
      setCreating(false);
    }
  };

  const getActiveRate = () => {
    return rates[selectedType] || (selectedType === "bcv" ? 36.50 : 42.00);
  };

  return (
    <div className={`w-full flex-1 flex flex-col ${isDesktopColumn ? "px-2 py-4" : "max-w-md mx-auto px-4 py-6"}`}>
      {/* Header */}
      {!hideHeader && (
        <div className="flex items-center justify-between mb-6 animate-fade-in">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-tr from-brand-600 to-emerald-400 p-2 rounded-xl">
              <Coins className="h-5 w-5 text-white" />
            </div>
            <span className="font-extrabold text-lg text-white">Vakita.ve</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-gray-900/80 px-3 py-1.5 rounded-full border border-gray-800 text-xs">
              <User className="h-3.5 w-3.5 text-brand-500" />
              <span className="font-bold text-gray-200">{user?.username}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => signOut()}
              className="text-gray-400 hover:text-red-400 hover:bg-red-950/20 rounded-xl"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Exchange Rate Banner */}
      {!hideRates && (
        <Card className="glass-card p-4 rounded-2xl mb-6 relative overflow-hidden animate-fade-in border-0 ring-0 bg-transparent">
          <div className="absolute top-0 right-0 p-4 opacity-10 flex">
            <TrendingUp className="h-16 w-16 text-brand-500" />
          </div>
          <CardContent className="p-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-400 animate-pulse" />
                <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">
                  Tasa del Dólar del Día
                </span>
              </div>
              {rateLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-500" />}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setSelectedType("bcv")}
                className={`p-3 rounded-xl border text-left transition ${
                  selectedType === "bcv"
                    ? "bg-brand-500/10 border-brand-500/40 text-white"
                    : "bg-gray-950/40 border-transparent text-gray-400 hover:border-gray-800"
                }`}
              >
                <div className="text-[10px] uppercase font-bold text-gray-400 mb-1">Oficial (BCV)</div>
                <div className="text-lg font-extrabold">
                  {rates.bcv ? `${rates.bcv.toFixed(2)}` : "36.50"}{" "}
                  <span className="text-xs font-normal">Bs</span>
                </div>
                {selectedType === "bcv" && (
                  <Badge className="mt-1 bg-brand-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
                    ACTIVA
                  </Badge>
                )}
              </button>

              <button
                onClick={() => setSelectedType("paralelo")}
                className={`p-3 rounded-xl border text-left transition ${
                  selectedType === "paralelo"
                    ? "bg-brand-500/10 border-brand-500/40 text-white"
                    : "bg-gray-950/40 border-transparent text-gray-400 hover:border-gray-800"
                }`}
              >
                <div className="text-[10px] uppercase font-bold text-gray-400 mb-1">Paralelo</div>
                <div className="text-lg font-extrabold">
                  {rates.paralelo ? `${rates.paralelo.toFixed(2)}` : "42.00"}{" "}
                  <span className="text-xs font-normal">Bs</span>
                </div>
                {selectedType === "paralelo" && (
                  <Badge className="mt-1 bg-brand-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded">
                    ACTIVA
                  </Badge>
                )}
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Toggle Create / List view */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-white">Mis Vakitas</h2>
          {!showCreate && (
            <Button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-xl"
              size="sm"
            >
              <Plus className="h-3.5 w-3.5" /> Nueva
            </Button>
          )}
        </div>

        {storeError && (
          <Alert variant="destructive" className="mb-4 rounded-xl bg-red-950/50 border-red-500/30">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex justify-between items-center w-full">
              <span className="text-red-200 text-xs">{storeError}</span>
              <Button variant="ghost" size="icon" onClick={clearError} className="font-bold hover:text-red-400 ml-2 h-6 w-6">
                ×
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {showCreate ? (
          <Card className="glass-card p-5 rounded-2xl animate-fade-in text-left border-0 ring-0 bg-transparent">
            <CardContent className="p-0">
              <h3 className="font-bold text-white mb-4 text-sm uppercase tracking-wider">Crear Nueva Vakita</h3>
              {createError && <p className="text-red-400 text-xs mb-3">{createError}</p>}
              
              <form onSubmit={handleCreateVakita} className="space-y-4">
                <div>
                  <Label className="block text-xs font-semibold text-gray-300 mb-1.5">Nombre de la Vakita</Label>
                  <Input
                    type="text"
                    placeholder="ej: Comida del Viernes 🍔"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <Label className="block text-xs font-semibold text-gray-300 mb-1.5">Descripción (Opcional)</Label>
                  <Textarea
                    placeholder="Para qué reuniremos, presupuesto aproximado, etc."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2.5 rounded-xl text-sm resize-none"
                  />
                </div>

                <div>
                  <Label className="block text-xs font-semibold text-gray-300 mb-1.5">Meta de Recaudación (USD - Opcional)</Label>
                  <Input
                    type="number"
                    placeholder="ej: 100"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <Label className="block text-xs font-semibold text-gray-300 mb-1.5">Fecha Límite (Opcional)</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl text-sm"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowCreate(false)}
                    className="flex-1 py-2.5 bg-gray-800 text-gray-300 font-bold rounded-xl text-xs hover:bg-gray-700"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating}
                    className="flex-1 py-2.5 bg-brand-600 text-white font-bold rounded-xl text-xs hover:bg-brand-500 flex items-center justify-center"
                  >
                    {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Crear Vakita"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <div className="flex-1 flex flex-col">
            {vakitaLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[200px]">
                <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
                <span className="text-xs text-gray-400 mt-2">Cargando tus vakitas...</span>
              </div>
            ) : vakitas.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center min-h-[250px] border border-dashed border-gray-800 rounded-3xl p-6 text-center">
                <Coins className="h-10 w-10 text-gray-600 mb-3" />
                <p className="text-gray-400 text-sm font-medium">No estás en ninguna vakita todavía</p>
                <p className="text-gray-500 text-xs mt-1 mb-4">Crea una nueva vakita o escanea un QR para unirte a una.</p>
                <Button
                  onClick={() => setShowCreate(true)}
                  variant="outline"
                  className="py-2.5 px-4 bg-gray-900 hover:bg-gray-800 text-brand-400 border-brand-500/20 text-xs font-bold rounded-xl"
                >
                  Crear mi primera Vakita
                </Button>
              </div>
            ) : (
              <div className={`space-y-3 overflow-y-auto pr-1 no-scrollbar ${isDesktopColumn ? "flex-1 max-h-[calc(100vh-16rem)]" : "max-h-[50vh]"}`}>
                {vakitas.map((v) => (
                  <Card
                    key={v.id}
                    className="glass-card hover:bg-gray-800/40 p-4 rounded-2xl flex items-center justify-between text-left transition group cursor-pointer border-0 ring-0 bg-transparent"
                  >
                    <button
                      onClick={() => onSelectVakita(v.id)}
                      className="w-full flex items-center justify-between"
                    >
                      <div>
                        <h3 className="font-bold text-white text-base group-hover:text-brand-400 transition">
                          {v.name}
                        </h3>
                        {v.description && (
                          <p className="text-gray-400 text-xs truncate max-w-[280px] mt-0.5">
                            {v.description}
                          </p>
                        )}
                        <Badge variant="outline" className="mt-2 text-[10px] text-gray-500 bg-gray-900/60 px-2 py-0.5 rounded border-gray-800">
                          {v.creator_id === user?.id ? "Eres Administrador" : "Miembro"}
                        </Badge>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-500 group-hover:text-brand-500 group-hover:translate-x-1 transition" />
                    </button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
