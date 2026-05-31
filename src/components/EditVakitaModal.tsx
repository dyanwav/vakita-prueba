import React, { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useVakitaStore } from "../store/useVakitaStore";
import { Loader2, Settings2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface EditVakitaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EditVakitaModal: React.FC<EditVakitaModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user } = useAuthStore();
  const { currentVakita, updateVakita, error: storeError, clearError } = useVakitaStore();

  const [name, setName] = useState(currentVakita?.name || "");
  const [description, setDescription] = useState(currentVakita?.description || "");
  const [targetAmount, setTargetAmount] = useState(
    currentVakita?.target_amount ? currentVakita.target_amount.toString() : ""
  );
  const [endDate, setEndDate] = useState(currentVakita?.end_date || "");
  const [loading, setLoading] = useState(false);

  if (!isOpen || !currentVakita) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !currentVakita) return;
    if (!name.trim()) return;

    setLoading(true);
    clearError();

    const parsedAmount = targetAmount ? parseFloat(targetAmount) : undefined;

    const success = await updateVakita(
      currentVakita.id,
      {
        name: name.trim(),
        description: description.trim(),
        target_amount: parsedAmount,
        end_date: endDate || undefined,
      },
      user.id
    );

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
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-brand-500/10 rounded-lg">
              <Settings2 className="h-4 w-4 text-brand-400" />
            </div>
            <DialogTitle className="font-extrabold text-white text-lg">Editar Vakita</DialogTitle>
          </div>
          <DialogDescription className="sr-only">
            Formulario para editar los datos de la vakita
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

          {/* Name */}
          <div>
            <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Nombre de la Vakita
            </Label>
            <Input
              type="text"
              placeholder="ej: Comida del Viernes 🍔"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-2xl text-sm font-bold h-auto"
            />
          </div>

          {/* Description */}
          <div>
            <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Descripción (Opcional)
            </Label>
            <Textarea
              placeholder="Para qué reuniremos, presupuesto aproximado, etc."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 rounded-2xl text-sm resize-none"
            />
          </div>

          {/* Target Amount */}
          <div>
            <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Meta de Recaudación (USD)
            </Label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400 font-bold text-sm">
                $
              </span>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="ej: 100"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-3 rounded-2xl text-sm h-auto"
              />
            </div>
            <p className="text-[10px] text-gray-500 mt-1">
              Déjalo vacío si no quieres establecer una meta.
            </p>
          </div>

          {/* End Date */}
          <div>
            <Label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Fecha Límite (Opcional)
            </Label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl text-sm h-auto"
            />
            <p className="text-[10px] text-gray-500 mt-1">
              Fecha límite para alcanzar la meta de recaudación.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold rounded-2xl text-sm h-auto"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 bg-gradient-to-r from-brand-600 to-emerald-500 text-white font-bold rounded-2xl transition duration-200 active:scale-95 shadow-lg flex items-center justify-center text-sm h-auto"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                "Guardar Cambios"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
