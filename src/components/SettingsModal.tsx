import React, { useRef, useState } from 'react';
import { Download, RefreshCw, Smartphone, Trash2, Upload, X } from 'lucide-react';
import { APP_VERSION, applyUpdate, latestVersion, versionLabel } from '../utils/update';
import { UserProgress } from '../types/revision';
import { exportProgressJSON } from '../utils/storage';
import { pediStore } from '../utils/pediStore';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  progress: UserProgress;
  onImportProgress: (data: UserProgress) => void;
  onResetProgress: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  progress,
  onImportProgress,
  onResetProgress,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [upMsg, setUpMsg] = useState<string | null>(null);
  const [upAvail, setUpAvail] = useState(false);

  const checkUpdate = async () => {
    setUpMsg('Vérification…');
    const v = await latestVersion();
    if (!v) setUpMsg('Pas de réseau : réessaie plus tard.');
    else if (v !== APP_VERSION) {
      setUpAvail(true);
      setUpMsg(`Nouvelle version du ${versionLabel(v)} disponible.`);
    } else setUpMsg('Tu as la dernière version ✓');
  };

  if (!open) return null;

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && typeof parsed === 'object' && 'completedSheets' in parsed) {
          const { pedi, ...main } = parsed;
          onImportProgress(main as UserProgress);
          const withPedi = pediStore.replace(pedi);
          setStatusMsg(withPedi ? 'Progression importée (fac + pédi + anat) !' : 'Progression importée ! (ancienne sauvegarde, sans la pédi)');
        } else {
          setStatusMsg('Fichier de sauvegarde invalide.');
        }
      } catch {
        setStatusMsg('Erreur lors de la lecture du fichier JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Paramètres & Synchronisation PWA</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-ink hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mise à jour */}
        <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-bold text-ink flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-teal-400" />
              Mise à jour de l'app
            </div>
            <span className="text-[11px] text-slate-400">version du {versionLabel()}</span>
          </div>
          <p className="text-xs text-slate-400">Récupère la dernière version sans supprimer l'app de ton écran d'accueil. Ta progression est gardée.</p>
          <div className="flex flex-wrap items-center gap-2">
            {upAvail ? (
              <button
                onClick={() => {
                  setUpMsg('Mise à jour…');
                  applyUpdate();
                }}
                className="btn-3d px-4 py-2 bg-teal-500 text-white text-sm cursor-pointer"
              >
                Mettre à jour maintenant
              </button>
            ) : (
              <button onClick={checkUpdate} className="btn-3d btn-soft px-4 py-2 bg-slate-900 border-2 border-slate-800 text-ink text-sm cursor-pointer">
                Vérifier les mises à jour
              </button>
            )}
            {upMsg && <span className="text-xs font-semibold text-slate-300">{upMsg}</span>}
          </div>
        </div>

        {/* PWA Install Guide */}
        <div className="rounded-xl bg-teal-500/10 border border-teal-500/30 p-4 space-y-2">
          <div className="text-sm font-bold text-teal-300 flex items-center gap-2">
            <Smartphone className="w-4 h-4" />
            Installer sur téléphone (PWA hors-ligne)
          </div>
          <ul className="text-xs text-slate-200 space-y-1.5 list-disc list-inside">
            <li>
              <strong>Android (Chrome)</strong> : Menu ⋮ → <em>Ajouter à l'écran d'accueil</em> /{' '}
              <em>Installer l'application</em>.
            </li>
            <li>
              <strong>iPhone (Safari)</strong> : Bouton Partager ↑ →{' '}
              <em>Sur l'écran d'accueil</em>.
            </li>
            <li>
              <strong>PC (Chrome / Edge)</strong> : Icône d'installation dans la barre d'adresse.
            </li>
          </ul>
        </div>

        {/* Backup / Sync */}
        <div className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sauvegarde & transfert PC ↔ Mobile
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                exportProgressJSON(progress);
                setStatusMsg('Fichier de sauvegarde téléchargé.');
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-ink text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4 text-teal-400" />
              Exporter JSON
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-ink text-xs font-semibold cursor-pointer"
            >
              <Upload className="w-4 h-4 text-sky-400" />
              Importer JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImport}
            />
          </div>
          {statusMsg && <p className="text-xs text-teal-300">{statusMsg}</p>}
        </div>

        {/* Reset */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Remettre toute la progression à zéro</span>
          <button
            onClick={() => {
              if (window.confirm('Effacer toute ta progression de révision ?')) {
                onResetProgress();
                setStatusMsg('Progression réinitialisée.');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        </div>
      </div>
    </div>
  );
};
