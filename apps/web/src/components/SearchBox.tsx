import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useShop } from '../lib/shop';

/** Search input with live suggestions (English or Hinglish, e.g. "aloo"). Enter searches; clicking a suggestion opens the product. */
export function SearchBox({ q, setQ, onSubmit, className = '', inputClass = '', iconClass = '' }: {
  q: string;
  setQ: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  className?: string;
  inputClass?: string;
  iconClass?: string;
}) {
  const { area } = useShop();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLFormElement>(null);

  // Ask the server ~200 ms after the last keystroke.
  useEffect(() => {
    const t = setTimeout(() => setTyped(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => setActive(-1), [typed]);
  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const suggest = useQuery({
    queryKey: ['catalog', 'suggest', area?.id ?? '', typed],
    queryFn: () => api.catalog.suggest(area!.id, typed),
    enabled: !!area && typed.length >= 1,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
  const list = open && q.trim() ? suggest.data?.suggestions ?? [] : [];

  const go = (id: string) => {
    setOpen(false);
    nav(`/item/${id}`);
  };

  return (
    <form
      ref={box}
      className={`relative ${className}`}
      onSubmit={(e) => {
        setOpen(false);
        if (active >= 0 && list[active]) {
          e.preventDefault();
          go(list[active]!.id);
        } else onSubmit(e);
      }}
    >
      <Search size={18} className={iconClass} />
      <input
        className={inputClass}
        placeholder='Search "tomato", "aloo", "palak"…'
        value={q}
        autoComplete="off"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!list.length) return;
          if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => (a + 1) % list.length));
          else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => (a <= 0 ? list.length - 1 : a - 1)));
          else if (e.key === 'Escape') setOpen(false);
        }}
      />
      {list.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-2xl border border-line bg-white shadow-lift" role="listbox">
          {list.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(s.id)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink hover:bg-cream/70 ${i === active ? 'bg-cream/70' : ''}`}
              >
                <Search size={14} className="shrink-0 text-muted" />
                <span className="truncate">{s.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
