import React, { useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  Download,
  HardDrive,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

interface SaasAuthModalProps {
  open: boolean;
  user: User | null;
  hasRemoteStore: boolean;
  lastSavedAtMs?: number;
  storeSlug: string;
  accentColor?: string;
  contextHint?: string;
  onClose: () => void;
  onRefreshAuthUser: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onForceCloudSync?: () => Promise<void>;
  onExportWorkspace?: () => void;
  onResetLocalWorkspace?: () => void;
  showToast: (msg: string) => void;
}

type AuthTab = 'login' | 'signup' | 'reset';

function mapFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/user-disabled':
      return 'Ce compte a été désactivé.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cet e-mail. Connectez-vous.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Patientez quelques instants.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Fenêtre Google fermée avant validation.';
    case 'auth/operation-not-allowed':
      return 'La connexion par e-mail/mot de passe doit être activée dans Firebase Console (Authentication → Sign-in method). Utilisez Google ci-dessus en attendant.';
    default:
      return 'Authentification impossible. Vérifiez votre connexion et réessayez.';
  }
}

export const SaasAuthModal: React.FC<SaasAuthModalProps> = React.memo(({
  open,
  user,
  hasRemoteStore,
  lastSavedAtMs,
  storeSlug,
  accentColor = '#111315',
  contextHint,
  onClose,
  onRefreshAuthUser,
  onSignOut,
  onForceCloudSync,
  onExportWorkspace,
  onResetLocalWorkspace,
  showToast,
}) => {
  const [tab, setTab] = useState<AuthTab>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const isObsidian = accentColor.toLowerCase() === '#111315';
  const primaryStyle = isObsidian
    ? { backgroundColor: '#FFFFFF', color: '#0B0C0E' }
    : { backgroundColor: accentColor, color: '#FFFFFF' };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Session Google connectée & sauvegardée');
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;

    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      if (tab === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        showToast('Connexion réussie · Session restaurée');
        onClose();
      } else if (tab === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim().slice(0, 60) });
        }
        await sendEmailVerification(cred.user).catch(() => {});
        await onRefreshAuthUser();
        setInfoMsg(
          'Compte créé ! Un e-mail de vérification vient d’être envoyé. Vos réglages locaux sont déjà conservés.'
        );
        showToast('Compte créé avec succès');
      } else {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfoMsg('E-mail de réinitialisation envoyé à ' + cleanEmail);
      }
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await sendEmailVerification(auth.currentUser);
      setInfoMsg('Lien de vérification renvoyé à ' + (auth.currentUser.email || ''));
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await onRefreshAuthUser();
      if (auth.currentUser?.emailVerified) {
        showToast('E-mail vérifié · Synchronisation cloud activée');
        setInfoMsg('Adresse e-mail vérifiée.');
      } else {
        setInfoMsg('Pas encore vérifié — cliquez sur le lien reçu par e-mail puis réessayez.');
      }
    } finally {
      setBusy(false);
    }
  };

  const formattedSavedTime = lastSavedAtMs
    ? new Date(lastSavedAtMs).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'À l’instant';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Authentification & Sauvegarde de session"
    >
      <div className="studio-surface-elevated w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-4 max-h-[92dvh] overflow-y-auto">
        <div className="w-10 h-1.5 bg-white/20 rounded-full mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {user ? 'Session & Sauvegarde Korsa' : 'Connexion Chauffeur / Propriétaire'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {contextHint ||
                (user
                  ? 'Vos personnalisations restent sauvegardées en local et dans votre espace cloud.'
                  : 'Connectez votre session pour conserver vos données sur tous vos appareils.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Local + Cloud Status Summary Strip */}
        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
              <HardDrive className="w-3.5 h-3.5" />
              Persistance locale active
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Sauvé {formattedSavedTime}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5" />
              {user
                ? hasRemoteStore
                  ? 'Cloud Firebase connecté'
                  : user.emailVerified
                  ? 'Prêt pour sauvegarde Cloud'
                  : 'En attente vérification e-mail'
                : 'Mode local (rechargement préservé)'}
            </span>
            <span className="font-mono text-[11px] text-slate-300">/{storeSlug}</span>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-2.5 text-xs text-emerald-200">
            {infoMsg}
          </div>
        )}

        {user ? (
          <div className="space-y-4">
            <div className="ios-group p-4 flex items-center gap-3.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profil'}
                  className="w-11 h-11 rounded-full object-cover border border-white/20 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white font-display font-bold shrink-0">
                  {(user.displayName || user.email || 'K').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-white truncate">
                  {user.displayName || 'Propriétaire Korsa'}
                </div>
                <div className="text-xs text-slate-400 truncate font-mono">
                  {user.email}
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-[11px]">
                  {user.emailVerified ? (
                    <span className="text-emerald-300 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Compte vérifié
                    </span>
                  ) : (
                    <span className="text-amber-300 inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      E-mail non vérifié (sauvegarde locale active)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!user.emailVerified && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-3.5 space-y-2.5">
                <p className="text-xs text-amber-100">
                  Vérifiez votre e-mail pour activer la synchronisation temps réel avec vos pages /c/{storeSlug} et /d/{storeSlug}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResendVerification}
                    className="min-h-[34px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-medium text-white cursor-pointer"
                  >
                    Renvoyer le lien
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCheckVerification}
                    className="min-h-[34px] px-3 rounded-full bg-amber-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    J’ai vérifié
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {onForceCloudSync && user.emailVerified && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onForceCloudSync();
                    } finally {
                      setBusy(false);
                    }
                  }}
                  style={primaryStyle}
                  className="min-h-[42px] px-4 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Cloud className="w-4 h-4" />
                  Synchroniser Cloud
                </button>
              )}

              {onExportWorkspace && (
                <button
                  type="button"
                  onClick={onExportWorkspace}
                  className="min-h-[42px] px-4 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Exporter (.json)
                </button>
              )}
            </div>

            {onResetLocalWorkspace && (
              <div className="pt-1">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="w-full min-h-[38px] rounded-xl text-xs text-slate-400 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Réinitialiser les réglages par défaut
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-400/25">
                    <span className="text-[11px] text-rose-200">
                      Confirmer la réinitialisation locale ?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-white cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onResetLocalWorkspace();
                          setConfirmReset(false);
                          onClose();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Confirmer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={async () => {
                setBusy(true);
                try {
                  await onSignOut();
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
              disabled={busy}
              className="w-full min-h-[44px] rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 text-xs font-semibold text-rose-200 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Se déconnecter
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[46px] rounded-full bg-white text-slate-950 hover:bg-slate-200 font-display font-semibold text-sm inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              Continuer avec Google
            </button>

            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <div className="h-px flex-1 bg-white/10" />
              <span>ou par e-mail</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            {/* Auth Mode Switcher */}
            <div className="grid grid-cols-3 p-1 rounded-xl bg-black/30 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[34px] rounded-lg font-medium cursor-pointer transition-colors ${
                  tab === 'login' ? 'bg-white text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[34px] rounded-lg font-medium cursor-pointer transition-colors ${
                  tab === 'signup' ? 'bg-white text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Créer compte
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('reset');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`min-h-[34px] rounded-lg font-medium cursor-pointer transition-colors ${
                  tab === 'reset' ? 'bg-white text-slate-950 font-semibold' : 'text-slate-300'
                }`}
              >
                Oublié
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {tab === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Nom / Enseigne</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex : Karim Benali · Korsa Executive"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 px-3.5 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Adresse e-mail</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="chauffeur@enseigne.fr"
                    className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              {tab !== 'reset' && (
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Mot de passe</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6 caractères minimum"
                      className="w-full min-h-[42px] rounded-xl bg-white/[0.06] border border-white/15 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                style={primaryStyle}
                className="w-full min-h-[44px] rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {tab === 'signup' ? (
                  <>
                    <UserPlus className="w-4 h-4" />
                    {busy ? 'Création...' : 'Créer mon compte Korsa'}
                  </>
                ) : tab === 'reset' ? (
                  <>
                    <Mail className="w-4 h-4" />
                    {busy ? 'Envoi...' : 'Réinitialiser le mot de passe'}
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    {busy ? 'Connexion...' : 'Se connecter'}
                  </>
                )}
              </button>
            </form>

            {(onExportWorkspace || onResetLocalWorkspace) && (
              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                {onExportWorkspace && (
                  <button
                    type="button"
                    onClick={onExportWorkspace}
                    className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Sauvegarde JSON locale
                  </button>
                )}
                {onResetLocalWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetLocalWorkspace();
                      onClose();
                    }}
                    className="hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Réinitialiser
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
