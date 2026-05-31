import React, { useEffect, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { useVakitaStore } from "../store/useVakitaStore";
import { useExchangeStore } from "../store/useExchangeStore";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  UserPlus,
  Trash2,
  Edit2,
  Plus,
  QrCode,
  Users,
  Coins,
  TrendingUp,
  Loader2,
  Calendar,
  X,
  Settings2
} from "lucide-react";
import { AddContributionModal } from "./AddContributionModal";
import { EditVakitaModal } from "./EditVakitaModal";
import { ConfirmDialog } from "./ConfirmDialog";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertAction } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { Contribution } from "../lib/insforge";

interface VakitaDetailScreenProps {
  vakitaId: string;
  onBack: () => void;
  hideBackButton?: boolean;
  isDesktopColumn?: boolean;
}

export const VakitaDetailScreen: React.FC<VakitaDetailScreenProps> = ({
  vakitaId,
  onBack,
  hideBackButton = false,
  isDesktopColumn = false
}) => {
  const { user } = useAuthStore();
  const {
    currentVakita,
    members,
    contributions,
    fetchVakitaDetails,
    addMemberByName,
    removeMember,
    deleteContribution,
    calculateTotals,
    getFinancialStatus,
    loading,
    error: storeError,
    clearError
  } = useVakitaStore();
  
  const { selectedType, setSelectedType, getSelectedRate } = useExchangeStore();

  const [usernameToAdd, setUsernameToAdd] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  
  // Contribution modal state
  const [isContributionModalOpen, setIsContributionModalOpen] = useState(false);
  const [contributionToEdit, setContributionToEdit] = useState<Contribution | null>(null);

  // Edit vakita modal state
  const [isEditVakitaOpen, setIsEditVakitaOpen] = useState(false);

  // Confirm dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    description: "",
    onConfirm: () => {},
  });

  const openConfirm = (title: string, description: string, onConfirm: () => void) => {
    setConfirmDialog({ isOpen: true, title, description, onConfirm });
  };

  const closeConfirm = () => {
    setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
  };

  useEffect(() => {
    fetchVakitaDetails(vakitaId);
  }, [vakitaId]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameToAdd.trim()) return;

    setAddingMember(true);
    const success = await addMemberByName(vakitaId, usernameToAdd.trim());
    setAddingMember(false);
    if (success) {
      setUsernameToAdd("");
    }
  };

  const handleRemoveMember = (memberId: string) => {
    if (!user) return;
    openConfirm(
      "Eliminar Integrante",
      "¿Seguro que deseas eliminar a este integrante de la vakita? Esta acción no se puede deshacer.",
      async () => {
        closeConfirm();
        await removeMember(vakitaId, memberId, user.id);
      }
    );
  };

  const handleDeleteContribution = (id: string) => {
    if (!user) return;
    openConfirm(
      "Eliminar Aporte",
      "¿Seguro que deseas eliminar este aporte? Esta acción no se puede deshacer.",
      async () => {
        closeConfirm();
        await deleteContribution(id, user.id);
      }
    );
  };

  const handleEditContribution = (contrib: Contribution) => {
    setContributionToEdit(contrib);
    setIsContributionModalOpen(true);
  };

  const handleAddContribution = () => {
    setContributionToEdit(null);
    setIsContributionModalOpen(true);
  };

  const getUsername = (userId: string) => {
    const member = members.find(m => m.id === userId);
    return member ? member.username : "Cargando...";
  };

  // Generate invitation link for QR Code
  const inviteUrl = `${window.location.origin}?join=${vakitaId}`;
  
  const totals = calculateTotals();
  const activeRate = getSelectedRate();
  const isAdmin = currentVakita?.creator_id === user?.id;
  const { progressPercentage, suggestedContributions } = getFinancialStatus();

  if (loading && !currentVakita) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        <span className="text-xs text-gray-400 mt-2">Cargando detalles de la vakita...</span>
      </div>
    );
  }

  return (
    <div className={`w-full flex-1 flex flex-col relative ${isDesktopColumn ? "px-2 py-4 pb-20" : "max-w-md mx-auto px-4 py-6 pb-24"}`}>
      {/* Navigation Header */}
      <div className="flex items-center justify-between mb-6">
        {!hideBackButton ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="-ml-2 text-gray-400 hover:text-white hover:bg-gray-900 rounded-xl"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        ) : (
          <div className="w-9" />
        )}
        <span className="font-extrabold text-white text-sm uppercase tracking-wider">Detalles de la Vakita</span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowQrModal(true)}
          className="text-brand-400 hover:text-brand-300 bg-brand-500/10 border border-brand-500/20 rounded-xl"
          title="Mostrar QR de invitación"
        >
          <QrCode className="h-5 w-5" />
        </Button>
      </div>

      {storeError && (
        <Alert variant="destructive" className="mb-4 rounded-xl text-xs">
          <AlertDescription>{storeError}</AlertDescription>
          <AlertAction>
            <Button variant="ghost" size="icon-xs" onClick={clearError} className="text-destructive hover:text-red-400">
              <X className="h-3.5 w-3.5" />
            </Button>
          </AlertAction>
        </Alert>
      )}

      {/* Info Card */}
      <div className="glass-card p-5 rounded-3xl mb-5 text-left">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-extrabold text-white leading-tight">
              {currentVakita?.name}
            </h1>
            {currentVakita?.description && (
              <p className="text-gray-400 text-xs mt-1.5 leading-relaxed">
                {currentVakita.description}
              </p>
            )}
          </div>
          {isAdmin && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsEditVakitaOpen(true)}
              className="ml-2 text-gray-400 hover:text-brand-400 hover:bg-brand-500/10 border border-transparent hover:border-brand-500/20 rounded-xl flex-shrink-0"
              title="Editar vakita"
            >
              <Settings2 className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Currency and Totals Panel */}
        <div className="mt-5 grid grid-cols-2 gap-3 pt-4 border-t border-gray-800/80">
          <div>
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Total Recaudado</span>
            <div className="text-xl font-black text-brand-400 mt-1">
              ${totals.totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-gray-400 mt-0.5">
              ≈ {totals.totalVes.toLocaleString("es-VE")} Bs
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Tasa de Cambio</span>
            <div className="mt-1 flex justify-end gap-1.5">
              <button
                onClick={() => setSelectedType("bcv")}
                className={`px-2 py-0.5 text-[9px] font-bold rounded ${
                  selectedType === "bcv" ? "bg-brand-600 text-white" : "bg-gray-800 text-gray-400"
                }`}
              >
                BCV
              </button>
              <button
                onClick={() => setSelectedType("paralelo")}
                className={`px-2 py-0.5 text-[9px] font-bold rounded ${
                  selectedType === "paralelo" ? "bg-brand-600 text-white" : "bg-gray-800 text-gray-400"
                }`}
              >
                PARA
              </button>
            </div>
            <div className="text-xs font-semibold text-white mt-1.5 flex items-center justify-end gap-1">
              <TrendingUp className="h-3 w-3 text-brand-500" />
              <span>{activeRate.toFixed(2)} Bs</span>
            </div>
          </div>
        </div>

        {/* Progress Bar & Suggestions */}
        <div className="mt-4 pt-4 border-t border-gray-800/80">
          <div className="flex items-center justify-between text-xs text-gray-400 font-bold mb-1.5">
            <span>Progreso de Recaudación</span>
            {currentVakita?.target_amount && currentVakita.target_amount > 0 ? (
              <span className="text-brand-400 font-extrabold">{progressPercentage.toFixed(0)}%</span>
            ) : (
              <span className="text-gray-500 text-[10px]">Sin meta definida</span>
            )}
          </div>
          {currentVakita?.target_amount && currentVakita.target_amount > 0 ? (
            <Progress
              value={Math.min(progressPercentage, 100)}
              className="h-3 bg-slate-950 border border-slate-900 rounded-full [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-brand-600 [&>[data-slot=progress-indicator]]:to-emerald-400 [&>[data-slot=progress-indicator]]:rounded-full [&>[data-slot=progress-indicator]]:transition-all [&>[data-slot=progress-indicator]]:duration-700 [&>[data-slot=progress-indicator]]:ease-out"
            />
          ) : (
            <Progress
              value={totals.totalUsd > 0 ? 100 : 0}
              className="h-3 bg-slate-950 border border-slate-900 rounded-full [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-gray-700 [&>[data-slot=progress-indicator]]:to-gray-600 [&>[data-slot=progress-indicator]]:rounded-full [&>[data-slot=progress-indicator]]:opacity-40 [&>[data-slot=progress-indicator]]:transition-all [&>[data-slot=progress-indicator]]:duration-700 [&>[data-slot=progress-indicator]]:ease-out"
            />
          )}
          <div className="flex justify-between items-center text-[10px] text-gray-500 mt-1">
            <span>Recaudado: ${totals.totalUsd.toFixed(2)}</span>
            {currentVakita?.target_amount && currentVakita.target_amount > 0 ? (
              <span>Meta: ${currentVakita.target_amount.toFixed(2)}</span>
            ) : (
              <span className="text-gray-600 italic">Establece una meta al crear la vakita</span>
            )}
          </div>

          {/* Suggested Contributions — only if target & end_date are set */}
          {currentVakita?.target_amount && currentVakita.target_amount > 0 && currentVakita.end_date && suggestedContributions.daily > 0 && (
            <div className="mt-4 p-3 bg-brand-500/5 border border-brand-500/10 rounded-2xl">
              <span className="text-[10px] text-brand-400 uppercase font-black tracking-wider block mb-2">
                Aporte Sugerido Individual para Alcanzar la Meta
              </span>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-900">
                  <div className="text-[8px] text-gray-500 font-bold uppercase">Diario</div>
                  <div className="text-xs font-black text-white mt-0.5">
                    ${suggestedContributions.daily.toFixed(2)}
                  </div>
                  <div className="text-[8px] text-gray-400 mt-0.5">
                    ≈ {(suggestedContributions.daily * activeRate).toFixed(1)} Bs
                  </div>
                </div>
                <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-900">
                  <div className="text-[8px] text-gray-500 font-bold uppercase">Semanal</div>
                  <div className="text-xs font-black text-white mt-0.5">
                    ${suggestedContributions.weekly.toFixed(2)}
                  </div>
                  <div className="text-[8px] text-gray-400 mt-0.5">
                    ≈ {(suggestedContributions.weekly * activeRate).toFixed(1)} Bs
                  </div>
                </div>
                <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-900">
                  <div className="text-[8px] text-gray-500 font-bold uppercase">Mensual</div>
                  <div className="text-xs font-black text-white mt-0.5">
                    ${suggestedContributions.monthly.toFixed(2)}
                  </div>
                  <div className="text-[8px] text-gray-400 mt-0.5">
                    ≈ {(suggestedContributions.monthly * activeRate).toFixed(1)} Bs
                  </div>
                </div>
              </div>
              <div className="text-[9px] text-gray-500 text-center mt-2">
                Plazo límite: <span className="font-bold text-gray-400">{currentVakita.end_date}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Member Panel */}
      <div className="glass-card p-4 rounded-2xl mb-5 text-left">
        <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <UserPlus className="h-3.5 w-3.5 text-brand-500" />
          Agregar Integrante
        </h3>
        <form onSubmit={handleAddMember} className="flex gap-2">
          <Input
            type="text"
            placeholder="Buscar username de amigo..."
            value={usernameToAdd}
            onChange={(e) => setUsernameToAdd(e.target.value.trim())}
            className="flex-1 px-3 py-2 rounded-xl text-xs"
          />
          <Button
            type="submit"
            disabled={addingMember}
            className="px-3 bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold rounded-xl"
          >
            {addingMember ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Agregar"}
          </Button>
        </form>
      </div>

      {/* Tabs list (Members vs Contributions) */}
      <div className="flex-1 flex flex-col min-h-0 text-left">
        
        {/* Members list */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-brand-500" />
              Integrantes ({members.length})
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <Badge
                key={m.id}
                variant="outline"
                className="inline-flex items-center gap-1.5 bg-gray-900/60 px-3 py-1.5 h-auto rounded-full border-gray-800 text-xs"
              >
                <span className="font-bold text-gray-200">{m.username}</span>
                {m.id === currentVakita?.creator_id && (
                  <Badge variant="secondary" className="text-[8px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 h-auto rounded">
                    Admin
                  </Badge>
                )}
                {isAdmin && m.id !== user?.id && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleRemoveMember(m.id)}
                    className="p-0.5 ml-1 text-gray-500 hover:text-red-400 rounded-full h-auto w-auto"
                    title="Eliminar de la vakita"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </Badge>
            ))}
          </div>
        </div>

        {/* Contributions list */}
        <div className="flex-1 flex flex-col min-h-0">
          <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Coins className="h-3.5 w-3.5 text-brand-500" />
            Registro de Aportes ({contributions.length})
          </h3>

          {contributions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center min-h-[150px] border border-dashed border-gray-850 rounded-2xl p-4 text-center mb-16">
              <Coins className="h-8 w-8 text-gray-600 mb-2" />
              <p className="text-gray-400 text-xs">Aún no hay aportes registrados</p>
              <p className="text-gray-500 text-[10px] mt-0.5">¡Sé el primero en registrar un aporte!</p>
            </div>
          ) : (
            <div className={`space-y-2.5 overflow-y-auto pr-1 no-scrollbar ${isDesktopColumn ? "flex-1 max-h-[calc(100vh-26rem)]" : "max-h-[35vh]"}`}>
              {contributions.map((c) => {
                const isOwn = c.user_id === user?.id;
                return (
                  <div
                    key={c.id}
                    className="glass-card p-3.5 rounded-2xl flex items-center justify-between gap-3 text-left transition border-l-2 border-l-brand-500/30"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-gray-200 text-xs">
                          {getUsername(c.user_id)}
                        </span>
                        <span className="text-[9px] text-gray-500 flex items-center gap-1">
                          <Calendar className="h-2.5 w-2.5" />
                          {c.contribution_date}
                        </span>
                      </div>
                      {c.description && (
                        <p className="text-gray-400 text-xs leading-relaxed break-words">
                          {c.description}
                        </p>
                      )}
                    </div>

                    <div className="text-right flex items-center gap-3">
                      <div>
                        <div className="font-extrabold text-white text-sm">
                          ${Number(c.amount_usd).toFixed(2)}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {Number(c.amount_ves).toLocaleString("es-VE")} Bs
                        </div>
                      </div>

                      {isOwn && (
                        <div className="flex flex-col gap-1.5 ml-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleEditContribution(c)}
                            className="p-1.5 text-gray-400 hover:text-brand-400 hover:bg-gray-800 rounded-lg"
                            title="Editar aporte"
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleDeleteContribution(c.id)}
                            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-lg"
                            title="Eliminar aporte"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Action Button for adding contribution */}
      <Button
        size="lg"
        onClick={handleAddContribution}
        className="absolute bottom-6 right-6 p-4 h-auto bg-brand-600 hover:bg-brand-500 text-white rounded-full shadow-lg shadow-brand-600/30 hover:shadow-brand-600/40 hover:scale-105 active:scale-95"
      >
        <Plus className="h-6 w-6" />
      </Button>

      {/* Contribution Add/Edit Modal */}
      {isContributionModalOpen && (
        <AddContributionModal
          isOpen={isContributionModalOpen}
          onClose={() => setIsContributionModalOpen(false)}
          contributionToEdit={contributionToEdit}
        />
      )}

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmLabel="Sí, eliminar"
        cancelLabel="Cancelar"
        onConfirm={confirmDialog.onConfirm}
        onCancel={closeConfirm}
        variant="danger"
      />

      {/* Edit Vakita Modal */}
      {isEditVakitaOpen && (
        <EditVakitaModal
          isOpen={isEditVakitaOpen}
          onClose={() => setIsEditVakitaOpen(false)}
        />
      )}

      {/* QR Code Invitation Modal */}
      <Dialog open={showQrModal} onOpenChange={setShowQrModal}>
        <DialogContent className="glass-card w-full max-w-sm rounded-3xl p-6 text-center border-0 ring-0 bg-transparent" showCloseButton={false}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowQrModal(false)}
            className="absolute top-4 right-4 p-1 hover:bg-gray-800 rounded-full text-gray-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </Button>

          <DialogHeader className="items-center">
            <div className="inline-flex items-center justify-center p-2.5 bg-brand-600/10 rounded-xl mb-2">
              <QrCode className="h-6 w-6 text-brand-500" />
            </div>
            <DialogTitle className="font-extrabold text-white text-base">Invita a tus Amigos</DialogTitle>
            <DialogDescription className="text-gray-400 text-xs px-2">
              Muestra este código QR o comparte el enlace para que tus panas se unan automáticamente a la vakita.
            </DialogDescription>
          </DialogHeader>

          <div className="bg-white p-4 rounded-2xl inline-block shadow-inner mx-auto">
            <QRCodeSVG
              value={inviteUrl}
              size={180}
              level="M"
              bgColor="#ffffff"
              fgColor="#0b0f19"
            />
          </div>

          <div className="bg-gray-950/60 p-3 rounded-2xl border border-gray-800 text-left">
            <span className="text-[8px] font-bold text-gray-500 uppercase tracking-widest block mb-1">Enlace de invitación</span>
            <div className="text-[10px] text-brand-400 break-all font-mono select-all">
              {inviteUrl}
            </div>
          </div>

          <Button
            variant="secondary"
            onClick={() => {
              navigator.clipboard.writeText(inviteUrl);
              toast.success("Enlace copiado al portapapeles");
            }}
            className="w-full py-2.5 bg-gray-800 text-gray-300 font-bold rounded-xl text-xs hover:bg-gray-700"
          >
            Copiar Enlace
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};
