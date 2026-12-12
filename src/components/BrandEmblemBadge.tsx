import React from 'react';
import { CarFront, Compass, Crown, Gem, ShieldCheck } from 'lucide-react';
import { BrandEmblem } from '../types/vtc';

interface BrandEmblemBadgeProps {
  emblem?: BrandEmblem;
  logoDataUrl?: string;
  brandName?: string;
  accentColor?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; icon: string; text: string }> = {
  sm: { box: 'w-7 h-7 rounded-lg', icon: 'w-3.5 h-3.5', text: 'text-xs' },
  md: { box: 'w-9 h-9 rounded-xl', icon: 'w-4 h-4', text: 'text-sm' },
  lg: { box: 'w-12 h-12 rounded-2xl', icon: 'w-6 h-6', text: 'text-lg' },
};

export const BrandEmblemBadge: React.FC<BrandEmblemBadgeProps> = ({
  emblem = 'crown',
  logoDataUrl,
  brandName = 'K',
  accentColor = '#111315',
  size = 'md',
}) => {
  const s = SIZE_CLASSES[size];

  if (logoDataUrl && logoDataUrl.startsWith('data:image/')) {
    return (
      <div
        className={`${s.box} overflow-hidden border border-white/25 bg-black/40 shrink-0 flex items-center justify-center shadow-sm`}
      >
        <img
          src={logoDataUrl}
          alt={brandName}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const initial = (brandName.trim().charAt(0) || 'K').toUpperCase();
  const bg =
    accentColor.toLowerCase() === '#111315'
      ? 'linear-gradient(135deg, #1E2430 0%, #0B0D12 100%)'
      : accentColor;

  return (
    <div
      className={`${s.box} border border-white/25 text-white shrink-0 flex items-center justify-center shadow-md font-display font-bold`}
      style={{ background: bg }}
      aria-hidden="true"
    >
      {emblem === 'monogram' && <span className={s.text}>{initial}</span>}
      {emblem === 'berline' && <CarFront className={s.icon} />}
      {emblem === 'crown' && <Crown className={s.icon} />}
      {emblem === 'shield' && <ShieldCheck className={s.icon} />}
      {emblem === 'compass' && <Compass className={s.icon} />}
      {emblem === 'diamond' && <Gem className={s.icon} />}
    </div>
  );
};
