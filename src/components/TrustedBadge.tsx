import { BadgeCheck } from 'lucide-react';

export default function TrustedBadge({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  const sizes = {
    sm: { badge: 'w-4 h-4', text: 'text-[11px]', pad: 'px-2 py-0.5', icon: 'w-3 h-3' },
    md: { badge: 'w-5 h-5', text: 'text-xs', pad: 'px-2.5 py-1', icon: 'w-4 h-4' },
  };
  const s = sizes[size];
  return (
    <span className={`inline-flex items-center gap-1 ${s.pad} rounded-full bg-blue-50 text-blue-700 font-semibold ${s.text} border border-blue-200`}>
      <BadgeCheck className={s.icon} />
      Trusted Seller
    </span>
  );
}
