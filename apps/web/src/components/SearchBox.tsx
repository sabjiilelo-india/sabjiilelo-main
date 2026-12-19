import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useShop } from '../lib/shop';
import { toast } from './toast';

// The browser's built-in speech recognition (Chrome, Edge, Safari). Not available everywhere, so the mic hides itself.
type SpeechRec = { lang: string; interimResults: boolean; maxAlternatives: number; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
const SpeechRecognitionCtor: (new () => SpeechRec) | undefined =
  typeof window !== 'undefined' ? (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition : undefined;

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
  const [listening, setListening] = useState(false);
  const rec = useRef<SpeechRec | null>(null);
  useEffect(() => () => rec.current?.stop(), []);

  function listen() {
    if (!SpeechRecognitionCtor) return;
    if (listening) return rec.current?.stop();
    const r = new SpeechRecognitionCtor();
    r.lang = 'en-IN'; // understands Indian accents and Hinglish words like "aloo", "palak"
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      const text = String(e.results?.[0]?.[0]?.transcript ?? '').replace(/[.,!?]+$/, '').trim();
      if (!text) return;
      setQ(text);
      setOpen(true);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast.error('Microphone is blocked', 'Allow microphone access in your browser to search by voice.');
      else if (e.error === 'no-speech') toast.info("Didn't hear anything", 'Tap the mic and say what you want, e.g. "tomato".');
      else if (e.error !== 'aborted') toast.error('Voice search failed', 'Please try again or type your search.');
    };
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
    }
  }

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
        className={`${inputClass}${SpeechRecognitionCtor ? ' pr-11' : ''}`}
        placeholder={listening ? 'Listening… say a vegetable name' : 'Search "tomato", "aloo", "palak"…'}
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
      {SpeechRecognitionCtor && (
        <button
          type="button"
          onClick={listen}
          aria-label={listening ? 'Stop listening' : 'Search by voice'}
          title="Search by voice"
          className={`absolute right-2 top-[22px] flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full transition ${listening ? 'animate-pulse bg-danger text-white' : 'text-muted hover:bg-cream hover:text-primary'}`}
        >
          <Mic size={18} />
        </button>
      )}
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
