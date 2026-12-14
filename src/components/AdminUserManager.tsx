import { useEffect, useState } from 'react';
import { X, Loader2, Search, ShieldCheck, ShieldOff, AlertCircle, CheckCircle2, KeyRound, UserX, PackageX, Phone, MapPin, CalendarDays } from 'lucide-react';
import { supabase, type Profile } from '@/lib/supabase';

type Props = {
  onClose: () => void;
};

type ProfileWithAdmin = Profile & { is_admin: boolean };

export default function AdminUserManager({ onClose }: Props) {
  const [profiles, setProfiles] = useState<ProfileWithAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, campus, avatar_url, is_admin, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (queryError) {
      setError(queryError.message);
      setProfiles([]);
    } else {
      setProfiles((data as ProfileWithAdmin[]) || []);
    }
    setLoading(false);
  }

  async function toggleAdmin(user: ProfileWithAdmin) {
    const makeAdmin = !user.is_admin;
    const name = user.full_name || 'this user';
    if (!confirm(makeAdmin ? `Make ${name} an admin?` : `Remove admin rights from ${name}?`)) return;
    setError('');
    setNotice('');
    setBusyId(user.id);
    const { error: rpcError } = await supabase.rpc('set_user_admin', {
      target_user_id: user.id,
      make_admin: makeAdmin,
    });
    setBusyId(null);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setNotice(makeAdmin ? `${name} is now an admin.` : `${name} is no longer an admin.`);
    await load();
  }

  async function resetPassword(user: ProfileWithAdmin) {
    const name = user.full_name || 'this user';
    const newPassword = prompt(`Enter a new password for ${name} (at least 6 characters):`);
    if (newPassword === null) return;
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setNotice('');
    setBusyId(user.id);
    const { error: rpcError } = await supabase.rpc('admin_set_user_password', {
      target_user_id: user.id,
      new_password: newPassword,
    });
    setBusyId(null);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setNotice(`Password updated for ${name}. They must sign in with the new password.`);
  }

  async function deleteListings(user: ProfileWithAdmin) {
    const name = user.full_name || 'this user';
    if (!confirm(`Delete all listings from ${name}? Their products, reviews, and featured deals will be removed. The account will stay active.`)) return;
    setError('');
    setNotice('');
    setBusyId(user.id);
    const { data: deletedCount, error: rpcError } = await supabase.rpc('admin_delete_user_products', {
      target_user_id: user.id,
    });
    setBusyId(null);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setNotice(`${Number(deletedCount || 0)} listing${Number(deletedCount || 0) === 1 ? '' : 's'} deleted for ${name}.`);
  }

  async function deleteAccount(user: ProfileWithAdmin) {
    const name = user.full_name || 'this user';
    if (!confirm(`Delete ${name}'s account permanently? All their listings and reviews will be removed. This cannot be undone.`)) return;
    setError('');
    setNotice('');
    setBusyId(user.id);
    const { error: rpcError } = await supabase.rpc('admin_delete_user', {
      target_user_id: user.id,
    });
    setBusyId(null);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setNotice(`${name}'s account was deleted.`);
    await load();
  }

  const filtered = profiles.filter((p) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (p.full_name || '').toLowerCase().includes(q) ||
      (p.phone || '').includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-2xl max-h-[calc(100dvh-0.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Admin</p>
            <h2 className="text-xl font-bold text-gray-900">Manage admins</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <p className="text-sm text-gray-500">
            Promote a user to admin so they can manage hot deals, announcements, images, and listings. Admins you promote can also be removed here.
          </p>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or phone..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white text-sm"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}
          {notice && (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl px-4 py-3">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {notice}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No users found.</p>
          ) : (
            <div className="space-y-2">
              {filtered.map((user) => (
                <div
                  key={user.id}
                  className={`rounded-xl border p-3 ${user.is_admin ? 'border-blue-200 bg-blue-50/50' : 'border-gray-200 bg-white'}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 text-emerald-700 font-semibold text-sm">
                      {user.full_name?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-gray-900 break-words">{user.full_name || 'Unnamed user'}</p>
                        {user.is_admin && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 shrink-0">
                            <ShieldCheck className="w-3 h-3" /> Admin
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          {user.phone || 'No phone number'}
                        </span>
                        {user.campus && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                            {user.campus}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-gray-400">
                          <CalendarDays className="w-3.5 h-3.5" />
                          Joined {new Date(user.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => toggleAdmin(user)}
                      disabled={busyId === user.id}
                      className={`inline-flex items-center justify-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-lg transition-colors disabled:opacity-60 ${
                        user.is_admin
                          ? 'text-red-600 hover:bg-red-50'
                          : 'text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {busyId === user.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : user.is_admin ? (
                        <>
                          <ShieldOff className="w-4 h-4" /> Remove admin
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" /> Make admin
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => resetPassword(user)}
                      disabled={busyId === user.id}
                      className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-60"
                      title="Set a new password for this user"
                    >
                      <KeyRound className="w-4 h-4" /> Reset password
                    </button>
                    <button
                      onClick={() => deleteListings(user)}
                      disabled={busyId === user.id}
                      className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-lg text-orange-600 hover:bg-orange-50 transition-colors disabled:opacity-60"
                      title="Delete all listings from this user"
                    >
                      <PackageX className="w-4 h-4" /> Delete listings
                    </button>
                    <button
                      onClick={() => deleteAccount(user)}
                      disabled={busyId === user.id}
                      className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60"
                      title="Delete this account permanently"
                    >
                      <UserX className="w-4 h-4" /> Delete account
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
