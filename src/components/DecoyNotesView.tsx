import { useRef, useState } from 'react';
import { MoreVertical, Plus, X } from 'lucide-react';

interface DecoyNotesViewProps {
  onExitDecoy: () => void;
}

export function DecoyNotesView({ onExitDecoy }: DecoyNotesViewProps) {
  const [notes, setNotes] = useState<string[]>([
    'Alışveriş: süt, ekmek, domates, zeytin',
    'Kitap önerisi: İçimizdeki Müzik',
    'Haftalık plan: yürüyüş ve erken uyku',
    'Çiçek sulama: salı ve cuma günleri',
  ]);
  const [draft, setDraft] = useState('');
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);

  const handleHeaderTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current > 900) {
      tapCountRef.current = 1;
    } else {
      tapCountRef.current += 1;
    }
    lastTapRef.current = now;
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      onExitDecoy();
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setNotes((prev) => [text, ...prev]);
    setDraft('');
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col">
      <header className="sticky top-0 bg-white border-b border-stone-200 px-4 sm:px-6 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={handleHeaderTap}
          className="text-base font-bold text-stone-900 cursor-pointer bg-transparent border-0 p-0"
        >
          Günlük Notlar
        </button>
        <button
          type="button"
          onClick={onExitDecoy}
          aria-label="Görünümü değiştir"
          title="Kilit ekranından çık"
          className="p-2 rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
        >
          <MoreVertical className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      <main className="max-w-xl w-full mx-auto px-4 py-8 flex flex-col gap-5">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Yeni not ekle…"
            className="flex-1 px-3 py-2 text-sm bg-white border border-stone-300 rounded-md"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-stone-900 text-white rounded-md hover:bg-stone-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Ekle</span>
          </button>
        </form>

        <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
          {notes.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="flex items-center justify-between gap-3 bg-white border border-stone-200 rounded-lg px-4 py-3 text-sm"
            >
              <span>{item}</span>
              <button
                type="button"
                aria-label="Notu sil"
                onClick={() => setNotes((prev) => prev.filter((_, i) => i !== idx))}
                className="p-1 text-stone-400 hover:text-stone-800 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <p className="text-[11px] text-stone-400 text-center mt-4">
          Geri dönmek için üstteki &ldquo;Günlük Notlar&rdquo; başlığına 3 kez dokunun veya sağ üstteki simgeye tıklayın.
        </p>
      </main>
    </div>
  );
}
