import React, { useEffect, useState } from 'react';
import { Save, Landmark } from 'lucide-react';
import { DriverPrivateInfo, VtcStore } from '../../types/vtc';
import { formatIban, isValidIban, isValidSiret } from '../../utils/validation';

interface LegalContactTabProps {
  store: VtcStore;
  privateInfo: DriverPrivateInfo;
  isAuthenticated: boolean;
  onChangeDraft: (patch: Partial<VtcStore>) => void;
  onSavePrivateInfo: (
    info: Omit<DriverPrivateInfo, 'ownerId' | 'email' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export const LegalContactTab: React.FC<LegalContactTabProps> = React.memo(({
  store,
  privateInfo,
  isAuthenticated,
  onChangeDraft,
  onSavePrivateInfo,
}) => {
  const [companyName, setCompanyName] = useState(
    privateInfo.companyName || store.companyName || ''
  );
  const [vtcCard, setVtcCard] = useState(privateInfo.vtcCardNumber || '');
  const [siren, setSiren] = useState(privateInfo.siren || '');
  const [evtcNumber, setEvtcNumber] = useState(privateInfo.evtcNumber || '');
  const [vatNumber, setVatNumber] = useState(privateInfo.vatNumber || '');
  const [billingEmail, setBillingEmail] = useState(privateInfo.billingEmail || '');
  const [headquartersAddress, setHeadquartersAddress] = useState(
    privateInfo.headquartersAddress || ''
  );
  const [iban, setIban] = useState(privateInfo.iban || '');
  const [bic, setBic] = useState(privateInfo.bic || '');
  const [bankAccountHolder, setBankAccountHolder] = useState(
    privateInfo.bankAccountHolder || ''
  );
  const [savingPrivate, setSavingPrivate] = useState(false);

  useEffect(() => {
    setCompanyName(privateInfo.companyName || store.companyName || '');
    setVtcCard(privateInfo.vtcCardNumber || '');
    setSiren(privateInfo.siren || '');
    setEvtcNumber(privateInfo.evtcNumber || '');
    setVatNumber(privateInfo.vatNumber || '');
    setBillingEmail(privateInfo.billingEmail || '');
    setHeadquartersAddress(privateInfo.headquartersAddress || '');
    setIban(privateInfo.iban || '');
    setBic(privateInfo.bic || '');
    setBankAccountHolder(privateInfo.bankAccountHolder || '');
  }, [privateInfo, store.companyName]);

  const siretValid = siren.trim().length > 0 && isValidSiret(siren);
  const ibanValid = iban.trim().length > 0 && isValidIban(iban);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrivate(true);
    try {
      await onSavePrivateInfo({
        companyName: companyName.trim().slice(0, 80),
        vtcCardNumber: vtcCard.trim().slice(0, 32),
        siren: siren.trim().slice(0, 24),
        evtcNumber: evtcNumber.trim().slice(0, 32),
        vatNumber: vatNumber.trim().slice(0, 32),
        billingEmail: billingEmail.trim().slice(0, 120),
        headquartersAddress: headquartersAddress.trim().slice(0, 160),
        iban: iban.trim().slice(0, 44),
        bic: bic.trim().toUpperCase().slice(0, 16),
        bankAccountHolder: bankAccountHolder.trim().slice(0, 80),
      });
    } finally {
      setSavingPrivate(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h3 className="ios-section-label">Ligne directe & Coordonnées vitrine</h3>
        <div className="ios-group p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-400">Téléphone direct</label>
            <input
              type="tel"
              maxLength={32}
              value={store.phone}
              onChange={(e) => onChangeDraft({ phone: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-400">WhatsApp</label>
            <input
              type="tel"
              maxLength={32}
              value={store.whatsapp}
              onChange={(e) => onChangeDraft({ whatsapp: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <label className="text-[11px] font-medium text-slate-400">Email réservations publiques</label>
            <input
              type="email"
              maxLength={120}
              value={store.contactEmail}
              onChange={(e) => onChangeDraft({ contactEmail: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
            />
          </div>
        </div>
      </section>

      <form onSubmit={handleSave} className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="ios-section-label">Mentions légales VTC & IBAN</h3>
          <span className="text-[11px] text-slate-400 px-3">
            {isAuthenticated ? 'Coffre privé chiffré' : 'Aperçu local'}
          </span>
        </div>

        <div className="ios-group divide-y divide-white/[0.08]">
          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Société / Dénomination</label>
              <input
                type="text"
                maxLength={80}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label className="font-medium text-slate-400">SIREN / SIRET</label>
                {siren.trim().length > 0 && (
                  <span
                    className={`font-semibold ${
                      siretValid ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {siretValid ? 'Valide' : 'À vérifier'}
                  </span>
                )}
              </div>
              <input
                type="text"
                maxLength={24}
                value={siren}
                onChange={(e) => setSiren(e.target.value)}
                placeholder="912 458 730 00018"
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm font-mono text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Carte Professionnelle VTC</label>
              <input
                type="text"
                maxLength={32}
                value={vtcCard}
                onChange={(e) => setVtcCard(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm font-mono text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">N° Registre EVTC</label>
              <input
                type="text"
                maxLength={32}
                value={evtcNumber}
                onChange={(e) => setEvtcNumber(e.target.value)}
                placeholder="EVTC075260412"
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm font-mono text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">N° TVA intracommunautaire</label>
              <input
                type="text"
                maxLength={32}
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value)}
                placeholder="FR48912458730"
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm font-mono text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Email facturation</label>
              <input
                type="email"
                maxLength={120}
                value={billingEmail}
                onChange={(e) => setBillingEmail(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-slate-400">Adresse du siège social</label>
              <input
                type="text"
                maxLength={160}
                value={headquartersAddress}
                onChange={(e) => setHeadquartersAddress(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>
          </div>

          <div className="p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Landmark className="w-3.5 h-3.5 text-slate-400" />
              <span>Coordonnées bancaires (virements & factures)</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label className="font-medium text-slate-400">IBAN</label>
                {iban.trim().length > 0 && (
                  <span
                    className={`font-semibold ${
                      ibanValid ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {ibanValid ? 'IBAN valide' : 'Format invalide'}
                  </span>
                )}
              </div>
              <input
                type="text"
                maxLength={44}
                value={iban}
                onChange={(e) => setIban(formatIban(e.target.value))}
                placeholder="FR76 3000 6000 ..."
                className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm font-mono text-white focus:outline-none focus:bg-white/[0.08]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-400">BIC / SWIFT</label>
                <input
                  type="text"
                  maxLength={16}
                  value={bic}
                  onChange={(e) => setBic(e.target.value.toUpperCase())}
                  className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm font-mono text-white focus:outline-none focus:bg-white/[0.08]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-400">Titulaire du compte</label>
                <input
                  type="text"
                  maxLength={80}
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl bg-white/[0.05] px-3 text-sm text-white focus:outline-none focus:bg-white/[0.08]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPrivate}
              className="w-full sm:w-auto min-h-[44px] px-5 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingPrivate ? 'Enregistrement...' : 'Sauvegarder mentions légales & IBAN'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
});
