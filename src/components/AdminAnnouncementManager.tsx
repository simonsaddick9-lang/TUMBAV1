import { useEffect, useState } from 'react';
import { X, Megaphone, Loader2, Plus, Trash2, Power } from 'lucide-react';
import { supabase, getAllAnnouncements, type Announcement } from '@/lib/supabase';

type Props = {
  onClose: () => void;
  onChanged: () => void;
};

export default function AdminAnnouncementManager({ onClose, onChanged }: Props) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const data = await getAllAnnouncements();
    setAnnouncements(data);
    setLoading(false);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!title.trim() && !body.trim()) {
      setError('Add a title or message before publishing.');
      return;
    }
    setSubmitting(true);
    const { error: insertError } = await supabase.from('announcements').insert({
      title: title.trim(),
      body: body.trim(),
      is_active: true,
    });
    setSubmitting(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setTitle('');
    setBody('');
    await load();
    onChanged();
  }

  async function toggleActive(ann: Announcement) {
    const { error: updateError } = await supabase
      .from('announcements')
      .update({ is_active: !ann.is_active, updated_at: new Date().toISOString() })
      .eq('id', ann.id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await load();
    onChanged();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this announcement permanently?')) return;
    const { error: deleteError } = await supabase.from('announcements').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    await load();
    onChanged();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[calc(100dvh-0.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-blue-600" /> Announcements
          </h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Create form */}
          <form onSubmit={handleCreate} className="bg-blue-50 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">New announcement</h3>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (short headline)"
              className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={2}
              placeholder="Message shown to all visitors..."
              className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm"
            />
            {error && <p className="text-red-600 text-xs">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Publish
            </button>
          </form>

          {/* Existing announcements */}
          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
            </div>
          ) : announcements.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No announcements yet.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className={`rounded-xl p-4 border ${ann.is_active ? 'border-blue-200 bg-blue-50/50' : 'border-gray-200 bg-gray-50'}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex-1 min-w-0">
                      {ann.title && (
                        <p className="text-sm font-semibold text-gray-900">{ann.title}</p>
                      )}
                      {ann.body && (
                        <p className="text-sm text-gray-600 mt-0.5">{ann.body}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-1.5">
                        {new Date(ann.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => toggleActive(ann)}
                        className={`p-2 rounded-lg transition-colors ${ann.is_active ? 'text-blue-600 hover:bg-blue-100' : 'text-gray-400 hover:bg-gray-200'}`}
                        title={ann.is_active ? 'Deactivate' : 'Activate'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(ann.id)}
                        className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${ann.is_active ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-500'}`}>
                    {ann.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
