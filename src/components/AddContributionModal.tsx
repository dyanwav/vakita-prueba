import React, { useEffect, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useVakitaStore } from "../store/useVakitaStore";
import { useExchangeStore } from "../store/useExchangeStore";
import { DollarSign, Calendar, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Contribution } from "../lib/insforge";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AddContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  contributionToEdit?: Contribution | null;
}

export const AddContributionModal: React.FC<AddContributionModalProps> = ({
  isOpen,
  onClose,
  contributionToEdit,
}) => {
  const { user } = useAuthStore();
  const { currentVakita, addContribution, updateContribution, error: storeError, clearError } = useVakitaStore();
  const { getSelectedRate, selectedType } = useExchangeStore();

  const [amount, setAmount] = useState(contributionToEdit ? contributionToEdit.amount_usd.toString() : "");
  const [currency, setCurrency] = useState<"USD" | "VES">("USD");
  const [description, setDescription] = useState(contributionToEdit ? contributionToEdit.description || "" : "");
  const [date, setDate] = useState(
    contributionToEdit
      ? contributionToEdit.contribution_date
      : new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState(false);

  const rate = getSelectedRate();

  // Clear errors on mount
  useEffect(() => {
    clearError();
  }, [clearError]);

  // Real-time conversion calculation derived from state
  const num = parseFloat(amount);
  let convertedText = "";
  if (!isNaN(num) && num > 0) {
    if (currency === "USD") {
      const ves = Math.round(num * rate * 100) / 100;
      convertedText = `Equivale a: ${ves.toLocaleString("es-VE")} Bs. (Tasa: ${rate.toFixed(2)} Bs)`;
    } else {
      const usd = Math.round((num / rate) * 100) / 100;
      convertedText = `Equivale a: $${usd.toLocaleString("en-US", { minimumFractionDigits: 2 })} (Tasa: ${rate.toFixed(2)} Bs)`;
    }
  }

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Por favor ingresa un monto válido");
      return;
    }

    if (!user || !currentVakita) return;

    setLoading(true);
    let success: boolean;

    // Calculate USD and VES amounts based on selected currency
    let usdAmount: number;
    let vesAmount: number;
    if (currency === "USD") {
      usdAmount = parsedAmount;
      vesAmount = Math.round(parsedAmount * rate * 100) / 100;
    } else {
      vesAmount = parsedAmount;
      usdAmount = Math.round((parsedAmount / rate) * 100) / 100;
    }

    if (contributionToEdit) {
      // Edit
      success = await updateContribution(
        contributionToEdit.id,
        {
          amount_usd: usdAmount,
          amount_ves: vesAmount,
          exchange_rate: rate,
          description,
          contribution_date: date || new Date().toISOString().split("T")[0],
        },
        user.id
      );
    } else {
      // Create
      success = await addContribution(
        currentVakita.id,
        user.id,
        usdAmount,
        vesAmount,
        rate,
        description,
        date
      );
    }

    setLoading(false);
    if (success) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card w-full max-w-md rounded-3xl overflow-hidden sm:max-w-md p-0 border-gray-800/60 gap-0">

        {/* Header */}
        <DialogHeader className="p-5 border-b border-gray-800">
          <DialogTitle className="font-extrabold text-white text-lg">
            {contributionToEdit ? "Editar Aporte" : "Registrar Aporte"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {contributionToEdit ? "Formulario para editar un aporte existente" : "Formulario para registrar un nuevo aporte"}
          </DialogDescription>
        </DialogHeader>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1 text-left">
          {storeError && (
            <Alert variant="destructive" className="rounded-xl">
              <AlertDescription className="flex justify-between items-center text-xs">
                <span>{storeError}</span>
                <button type="button" onClick={clearError} className="font-bold hover:text-red-400 ml-2">×</button>
              </AlertDescription>
            </Alert>
          )}

          {/* Amount and Currency */}
          <div>
            <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Monto a Aportar
            </Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 font-bold text-sm">
                  {currency === "USD" ? "$" : "Bs"}
                </span>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  className="w-full pl-8 pr-4 py-3 rounded-2xl text-sm font-bold h-auto"
                />
              </div>

              {/* Currency Toggle */}
              <div className="flex bg-gray-950/60 rounded-2xl p-1 border border-gray-800">
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={`px-3 py-1.5 rounded-xl font-extrabold text-xs transition ${
                    currency === "USD" ? "bg-brand-600 text-white" : "text-gray-400"
                  }`}
                >
                  USD
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("VES")}
                  className={`px-3 py-1.5 rounded-xl font-extrabold text-xs transition ${
                    currency === "VES" ? "bg-brand-600 text-white" : "text-gray-400"
                  }`}
                >
                  VES
                </button>
              </div>
            </div>
            
            {convertedText && (
              <p className="mt-2 text-xs font-semibold text-brand-400">
                {convertedText}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Descripción del Aporte (Opcional)
            </Label>
            <div className="relative">
              <span className="absolute top-3 left-3 text-gray-400">
                <FileText className="h-4 w-4" />
              </span>
              <Input
                type="text"
                placeholder="ej: Pago de las bebidas, carne, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl text-sm h-auto"
              />
            </div>
          </div>

          {/* Date (Optional) */}
          <div>
            <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Fecha del Aporte (Opcional)
            </Label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                <Calendar className="h-4 w-4" />
              </span>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl text-sm h-auto"
              />
            </div>
            <p className="text-[10px] text-gray-500 mt-1">
              Déjalo como está si el aporte es del día de hoy.
            </p>
          </div>

          {/* Action Button */}
          <Button
            type="submit"
            disabled={loading}
            className="w-full mt-4 py-3.5 bg-gradient-to-r from-brand-600 to-emerald-500 text-white font-bold rounded-2xl transition duration-200 active:scale-95 shadow-lg flex items-center justify-center text-sm h-auto"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : contributionToEdit ? (
              "Guardar Cambios"
            ) : (
              "Registrar Aporte"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
