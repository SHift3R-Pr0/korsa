import React from 'react';
import { CreditCard } from 'lucide-react';
import { VtcStore } from '../../types/vtc';
import { PAYMENT_METHOD_CHOICES } from '../../data/presets';

interface ServicesRulesTabProps {
  store: VtcStore;
  onChangeDraft: (patch: Partial<VtcStore>) => void;
}

const IosSwitch: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    aria-hidden="true"
    className={`w-[46px] h-[28px] rounded-full p-[3px] transition-colors duration-200 flex items-center shrink-0 ${
      on ? 'bg-emerald-500 justify-end' : 'bg-white/15 justify-start'
    }`}
  >
    <span className="w-[22px] h-[22px] rounded-full bg-white shadow-sm" />
  </span>
);

export const ServicesRulesTab: React.FC<ServicesRulesTabProps> = React.memo(({
  store,
  onChangeDraft,
}) => {
  const togglePaymentMethod = (method: string) => {
    const current = store.paymentMethods || [];
    if (current.includes(method)) {
      if (current.length <= 1) return;
      onChangeDraft({ paymentMethods: current.filter((m) => m !== method) });
    } else if (current.length < 6) {
      onChangeDraft({ paymentMethods: [...current, method] });
    }
  };

  const tips = store.tipPresets?.length === 3 ? store.tipPresets : [2, 5, 10];
  const updateTip = (idx: number, val: number) => {
    const next = [...tips];
    next[idx] = Math.max(0, Math.min(200, val || 0));
    onChangeDraft({ tipPresets: next });
  };

  return (
    <div className="space-y-5">
      {/* Services proposables (Course VTC + Coursier) */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Prestations proposées</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          {(
            [
              {
                key: 'serviceVtcPassengers',
                title: 'Course VTC (Passagers)',
                desc: 'Transferts ville, gares, aéroports & mise à disposition',
              },
              {
                key: 'serviceCourierExpress',
                title: 'Coursier express',
                desc: 'Livraison urgente de plis et paquets en porte-à-porte',
              },
              {
                key: 'serviceCourierCollect',
                title: 'Réception / Collecte coursier',
                desc: 'Retrait de commandes ou documents en boutique ou cabinet',
              },
            ] as const
          ).map((svc) => {
            const on = Boolean(store[svc.key]);
            return (
              <button
                key={svc.key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => onChangeDraft({ [svc.key]: !on })}
                className="w-full min-h-[56px] px-4 py-3 hover:bg-white/[0.03] active:bg-white/[0.05] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white">{svc.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5 leading-snug">{svc.desc}</div>
                </div>
                <IosSwitch on={on} />
              </button>
            );
          })}
        </div>
      </section>

      {/* Disponibilité & Paiements */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Créneaux & Paiements acceptés</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          <div className="p-3.5 space-y-2">
            <span className="text-xs font-medium text-slate-300 block px-0.5">
              Modes de réservation actifs
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/30">
              {(
                [
                  { key: 'allowImmediate', label: 'Immédiat' },
                  { key: 'allowScheduled', label: 'À l’avance' },
                  { key: 'allowHourly', label: 'Mise à dispo' },
                ] as const
              ).map((item) => {
                const on = Boolean(store[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onChangeDraft({ [item.key]: !on })}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      on
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300 px-0.5">
              <CreditCard className="w-3.5 h-3.5 text-slate-400" />
              <span>Moyens de règlement affichés (max 6)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_METHOD_CHOICES.map((method) => {
                const active = (store.paymentMethods || []).includes(method);
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => togglePaymentMethod(method)}
                    className={`min-h-[34px] px-3 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-slate-950 font-semibold'
                        : 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]'
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Passenger UX Checkboxes & Tip Presets */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Parcours client & Pourboires</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          {(
            [
              {
                key: 'allowClientCancel',
                label: 'Annulation client autorisée',
                sub: 'Permet d’annuler depuis le billet de suivi',
              },
              {
                key: 'showDriverCallOnTracking',
                label: 'Bouton appel direct chauffeur',
                sub: 'Visible pendant la prise en charge',
              },
              {
                key: 'requirePassengerPhone',
                label: 'Téléphone passager obligatoire',
                sub: 'Requis avant de confirmer la commande',
              },
              {
                key: 'enablePassengerNotes',
                label: 'Notes & digicode client',
                sub: 'N° de vol, siège bébé ou instructions',
              },
              {
                key: 'allowClientTips',
                label: 'Pourboires client autorisés',
                sub: 'Ajout rapide optionnel en un tap',
              },
            ] as const
          ).map((rule) => {
            const on = Boolean(store[rule.key]);
            return (
              <button
                key={rule.key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => onChangeDraft({ [rule.key]: !on })}
                className="w-full min-h-[52px] px-4 py-2.5 hover:bg-white/[0.03] active:bg-white/[0.05] flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white">{rule.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{rule.sub}</div>
                </div>
                <IosSwitch on={on} />
              </button>
            );
          })}

          {store.allowClientTips && (
            <div className="px-4 py-3 space-y-2">
              <span className="text-xs font-medium text-slate-300 block">
                3 montants rapides de pourboire (€)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {tips.map((amount, idx) => (
                  <label
                    key={idx}
                    className="min-h-[40px] rounded-xl bg-white/[0.06] px-3 flex items-center justify-between text-xs text-slate-400"
                  >
                    <span>#{idx + 1}</span>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={amount}
                      onChange={(e) => updateTip(idx, Number(e.target.value))}
                      className="w-12 bg-transparent text-right font-mono tabular-nums font-semibold text-white focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Wait Times & Policy */}
      <section className="space-y-2">
        <h3 className="ios-section-label">Attente offerte & Annulation</h3>
        <div className="ios-group divide-y divide-white/[0.08]">
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <label className="text-sm text-white">Attente offerte en ville (min)</label>
            <input
              type="number"
              min={0}
              max={120}
              value={store.freeWaitMinutes}
              onChange={(e) =>
                onChangeDraft({ freeWaitMinutes: Number(e.target.value) })
              }
              className="w-20 min-h-[36px] rounded-xl bg-white/[0.06] px-2.5 text-right text-sm font-mono tabular-nums text-white focus:outline-none"
            />
          </div>
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <label className="text-sm text-white">Attente offerte aéroport (min)</label>
            <input
              type="number"
              min={0}
              max={180}
              value={store.airportWaitMinutes}
              onChange={(e) =>
                onChangeDraft({ airportWaitMinutes: Number(e.target.value) })
              }
              className="w-20 min-h-[36px] rounded-xl bg-white/[0.06] px-2.5 text-right text-sm font-mono tabular-nums text-white focus:outline-none"
            />
          </div>
          <div className="px-4 py-3 space-y-1.5">
            <label className="text-xs font-medium text-slate-400 block">
              Politique d’annulation affichée
            </label>
            <input
              type="text"
              maxLength={160}
              value={store.cancellationPolicy}
              onChange={(e) =>
                onChangeDraft({ cancellationPolicy: e.target.value })
              }
              className="w-full min-h-[38px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
            />
          </div>
        </div>
      </section>
    </div>
  );
});
