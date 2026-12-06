/**
 * Product search helpers shared by the API (and any client-side filtering).
 * Shoppers often type Hindi words in English letters ("aloo", "pyaz", "tamatar"), while
 * the catalogue is in English (with the Hindi name sometimes in brackets). Each group below lists
 * words that mean the same product, in English and common Hinglish spellings.
 */
const PRODUCT_WORDS: string[][] = [
  ['potato', 'aloo', 'alu', 'aaloo', 'batata'],
  ['onion', 'pyaz', 'pyaaz', 'piyaz', 'kanda'],
  ['tomato', 'tamatar', 'tamater', 'tomatar'],
  ['brinjal', 'eggplant', 'baingan', 'baigan', 'begun'],
  ['cauliflower', 'gobi', 'gobhi', 'phool gobi', 'phoolgobi'],
  ['cabbage', 'patta gobi', 'pattagobi', 'band gobi', 'bandgobi'],
  ['lady finger', 'okra', 'bhindi', 'bhendi'],
  ['spinach', 'palak'],
  ['coriander', 'dhania', 'dhaniya', 'hara dhaniya'],
  ['chilli', 'chili', 'mirch', 'mirchi', 'hari mirch'],
  ['capsicum', 'bell pepper', 'shimla mirch', 'simla mirch'],
  ['ginger', 'adrak'],
  ['garlic', 'lehsun', 'lahsun', 'lasun'],
  ['carrot', 'gajar'],
  ['cucumber', 'kheera', 'khira', 'kakdi', 'kakri'],
  ['bottle gourd', 'lauki', 'louki', 'doodhi', 'ghia'],
  ['bitter gourd', 'karela'],
  ['ridge gourd', 'turai', 'tori', 'torai'],
  ['peas', 'matar', 'mutter'],
  ['beans', 'sem', 'phalli', 'fali'],
  ['pumpkin', 'kaddu', 'kadu'],
  ['radish', 'mooli', 'muli'],
  ['beetroot', 'chukandar', 'chukander'],
  ['lemon', 'nimbu', 'nimboo'],
  ['banana', 'kela'],
  ['raw banana', 'kachcha kela', 'kaccha kela', 'kacha kela'],
  ['apple', 'seb', 'saib'],
  ['mango', 'aam'],
  ['grapes', 'angoor', 'angur'],
  ['papaya', 'papita'],
  ['pomegranate', 'anar'],
  ['orange', 'santra', 'narangi', 'kinnow'],
  ['watermelon', 'tarbooz', 'tarbuj'],
  ['muskmelon', 'kharbuja', 'kharbooza', 'kharbuza'],
  ['guava', 'amrud', 'amrood'],
  ['pineapple', 'ananas'],
  ['mint', 'pudina'],
  ['fenugreek', 'methi'],
  ['turmeric', 'haldi'],
  ['sweet potato', 'shakarkand', 'shakarkandi'],
  ['mustard greens', 'sarson'],
  ['curry leaves', 'kadi patta', 'kadhi patta', 'curry patta'],
  ['dill', 'sua', 'suva'],
  ['custard apple', 'sitaphal', 'sharifa'],
  ['sweet lime', 'mosambi', 'mausambi'],
  ['coconut', 'nariyal', 'nariel'],
  ['drumstick', 'sahjan', 'saijan', 'moringa'],
  ['yam', 'suran', 'jimikand'],
  ['colocasia', 'arbi', 'arvi'],
  ['spring onion', 'hara pyaz', 'hari pyaz'],
  ['green', 'hara', 'hari'],
];

/** Lower-cases and folds common spelling variation (aa/a, ee/i, oo/u, w/v, ph/f, bh/b …) so "tamaatar" ~ "tamatar". */
export function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9 ]+/g, '')
    .replace(/(aa|ah)\b/g, 'a')
    .replace(/aa/g, 'a')
    .replace(/ee|ii/g, 'i')
    .replace(/oo|uu/g, 'u')
    .replace(/w/g, 'v')
    .replace(/ph/g, 'f')
    .replace(/(b|d|g|j|k|t|c)h+/g, '$1')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const NORMALIZED_GROUPS = PRODUCT_WORDS.map((g) => g.map((w) => ({ word: w, norm: normalizeSearch(w) })));

/**
 * Turns what the shopper typed into every term worth looking for: the text itself plus
 * English / Hinglish equivalents. A partly typed word ("tam") also finds its group.
 * The original text always comes first.
 */
export function expandSearch(query: string, max = 12): string[] {
  const raw = query.trim().toLowerCase();
  if (!raw) return [];
  const out = new Set<string>([raw]);
  const tokens = [raw, ...raw.split(/\s+/)].filter((t, i, a) => t.length >= 2 && a.indexOf(t) === i);
  for (const token of tokens) {
    const n = normalizeSearch(token);
    if (n.length < 2) continue;
    for (const group of NORMALIZED_GROUPS) {
      // A group matches when a word equals the token, or starts with it once the token is 3+ letters.
      const hit = group.some((w) => w.norm === n || (n.length >= 3 && w.norm.startsWith(n)));
      if (hit) group.forEach((w) => out.add(w.word));
    }
  }
  // Also search the folded spelling, so "tamaatar" finds "tamatar" products.
  const folded = normalizeSearch(raw);
  if (folded) out.add(folded);
  return [...out].slice(0, max);
}
