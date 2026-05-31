import React from "react";
import { AlertTriangle } from "lucide-react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogMedia,
} from "@/components/ui/alert-dialog";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: "danger" | "warning";
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
  variant = "danger",
}) => {
  if (!isOpen) return null;

  const isDanger = variant === "danger";

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <AlertDialogContent className="glass-card w-full max-w-sm rounded-3xl p-6 border-gray-800/60 shadow-2xl text-center sm:max-w-sm">

        {/* Icon */}
        <AlertDialogHeader>
          <AlertDialogMedia
            className={`mx-auto w-14 h-14 rounded-2xl mb-4 ${
              isDanger
                ? "bg-red-500/10 border border-red-500/20"
                : "bg-amber-500/10 border border-amber-500/20"
            }`}
          >
            <AlertTriangle
              className={`h-7 w-7 ${isDanger ? "text-red-400" : "text-amber-400"}`}
            />
          </AlertDialogMedia>

          {/* Content */}
          <AlertDialogTitle className="font-extrabold text-white text-base mb-2">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-gray-400 text-sm leading-relaxed">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Actions */}
        <AlertDialogFooter className="flex gap-3 sm:flex-row mt-2">
          <AlertDialogCancel
            onClick={onCancel}
            variant="secondary"
            className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold rounded-2xl text-sm h-auto border-0"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            variant={isDanger ? "destructive" : "default"}
            className={`flex-1 py-2.5 font-bold rounded-2xl text-sm h-auto ${
              isDanger
                ? "bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/20"
                : "bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/20"
            }`}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
