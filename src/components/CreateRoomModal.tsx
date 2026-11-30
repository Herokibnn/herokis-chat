import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';

interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, description: string) => Promise<void>;
}

export function CreateRoomModal({ open, onClose, onCreate }: CreateRoomModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Channel name is required');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await onCreate(trimmedName.slice(0, 40), description.trim().slice(0, 140));
      setName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create channel');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="animate-enter w-full max-w-md rounded-2xl border border-[#efe9de]/[0.08] bg-[#1c1a18] p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-medium text-[#efe9de]">New channel</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8a847a] transition-colors duration-150 hover:bg-[#262421] hover:text-[#efe9de]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-[#e5484d]/25 bg-[#e5484d]/10 px-3 py-2 text-xs text-[#f2a2a5]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-medium text-[#aaa398]">
              Channel name
            </label>
            <input
              type="text"
              required
              maxLength={40}
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="design-review"
              className="h-10 w-full rounded-lg border border-[#efe9de]/[0.08] bg-[#12110f] px-3 text-sm text-[#efe9de] placeholder-[#8a847a] outline-none transition-colors duration-150 focus:border-[#e07a3f]"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-[#aaa398]">
              Topic
            </label>
            <input
              type="text"
              maxLength={140}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional short description"
              className="h-10 w-full rounded-lg border border-[#efe9de]/[0.08] bg-[#12110f] px-3 text-sm text-[#efe9de] placeholder-[#8a847a] outline-none transition-colors duration-150 focus:border-[#e07a3f]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-[#efe9de]/[0.08] bg-[#262421] px-4 text-sm font-medium text-[#efe9de] transition-colors duration-150 hover:bg-[#2f2c28]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-9 rounded-lg bg-[#efe9de] px-4 text-sm font-medium text-[#12110f] transition-[background-color,transform] duration-150 hover:bg-[#e3dbcd] active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? 'Creating' : 'Create channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
