import React, { useMemo, useState } from 'react';
import { Smartphone, Eye, X, Radio, ExternalLink } from 'lucide-react';
import {
  BookingStatus,
  DriverStatus,
  VtcBooking,
  VtcDriver,
  VtcStore,
  VtcVehicle,
} from '../types/vtc';
import { DriverCockpitView } from './DriverCockpitView';

interface DriverAppPreviewModalProps {
  store: VtcStore;
  drivers: VtcDriver[];
  initialDriverId: string;
  bookings: VtcBooking[];
  vehicles: VtcVehicle[];
  onUpdateFleetDriverStatus: (driverId: string, status: DriverStatus) => Promise<void> | void;
  onUpdateBookingStatus: (
    bookingId: string,
    status: BookingStatus,
    driverMeta?: { id?: string; name?: string }
  ) => Promise<void>;
  onSwitchToClientPreview: () => void;
  onOpenDriverCockpitSlug?: (slug: string, driverCode?: string) => void;
  onClose: () => void;
}

export const DriverAppPreviewModal: React.FC<DriverAppPreviewModalProps> = React.memo(({
  store,
  drivers,
  initialDriverId,
  bookings,
  vehicles,
  onUpdateFleetDriverStatus,
  onUpdateBookingStatus,
  onSwitchToClientPreview,
  onOpenDriverCockpitSlug,
  onClose,
}) => {
  const [selectedDriverId, setSelectedDriverId] = useState(initialDriverId);

  const selectedDriver = useMemo(
    () =>
      drivers.find((d) => d.id === selectedDriverId) ||
      drivers[0] ||
      null,
    [drivers, selectedDriverId]
  );

  if (!selectedDriver) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm overflow-y-auto pt-safe-top pb-safe-bottom p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Top Bar */}
        <div className="studio-surface-elevated rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/[0.08] flex items-center justify-center text-white shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                Visuel App Chauffeur · {selectedDriver.name}
              </div>
              <div className="text-[11px] text-slate-400 font-mono truncate">
                Code {selectedDriver.appCode || 'KORSA-DRV'} · Synchronisée en direct avec le SaaS & l’App Client
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {drivers.length > 1 && (
              <select
                value={selectedDriver.id}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                aria-label="Changer de chauffeur"
                className="min-h-[36px] rounded-full bg-slate-900 border border-white/15 px-3 text-xs text-white cursor-pointer"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.appCode || 'App'})
                  </option>
                ))}
              </select>
            )}

            {onOpenDriverCockpitSlug && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDriverCockpitSlug(
                    store.slug,
                    selectedDriver.appCode || selectedDriver.id
                  );
                }}
                className="min-h-[36px] px-3.5 rounded-full bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/25 text-xs font-semibold text-sky-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Ouvrir /d/{store.slug}/{selectedDriver.appCode || selectedDriver.id}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToClientPreview();
              }}
              className="min-h-[36px] px-3.5 rounded-full bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Voir App Client (visuel)
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l’aperçu App Chauffeur"
              className="min-h-[36px] min-w-[36px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 text-center px-2">
          <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            Visuel d’exemple interactif réservé à cette application SaaS : acceptez ou démarrez une course ici pour mettre à jour l’App Client et le Dispatch.
          </span>
        </div>

        {/* Interactive Phone Frame */}
        <div className="max-w-[430px] mx-auto">
          <DriverCockpitView
            store={store}
            bookings={bookings}
            vehicles={vehicles}
            fleetDriver={selectedDriver}
            isPreviewFrame
            onUpdateFleetDriverStatus={onUpdateFleetDriverStatus}
            onUpdateBookingStatus={onUpdateBookingStatus}
          />
        </div>
      </div>
    </div>
  );
});
