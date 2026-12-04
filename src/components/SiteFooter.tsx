import { Mail, Phone, ShoppingBag } from 'lucide-react';
import type { SiteContacts } from '@/lib/supabase';

type Props = {
  contacts: SiteContacts;
};

export default function SiteFooter({ contacts }: Props) {
  const email = contacts.supportEmail.trim();
  const phone = contacts.supportPhone.trim();

  return (
    <footer className="bg-white border-t border-gray-100 mt-auto">
      <div className="max-w-[1600px] min-w-0 w-full mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-6 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-gray-400">
          <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
            <ShoppingBag className="w-4 h-4 text-gray-400" />
          </div>
          <span className="text-sm font-semibold">TUMBA SHOP</span>
        </div>

        {(email || phone) && (
          <div className="min-w-0 max-w-full flex flex-col sm:flex-row items-center gap-2 sm:gap-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Need help? Contact support</span>
            <div className="max-w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-5">
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="min-w-0 max-w-full break-all flex items-center gap-1.5 text-sm text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
                >
                  <Mail className="w-4 h-4" /> {email}
                </a>
              )}
              {phone && (
                <a
                  href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                  className="min-w-0 max-w-full break-all flex items-center gap-1.5 text-sm text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
                >
                  <Phone className="w-4 h-4" /> {phone}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
