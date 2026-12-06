import { describe, expect, it } from 'vitest';
import { expandSearch, normalizeSearch } from './search';

describe('expandSearch', () => {
  it('keeps the original text first', () => {
    expect(expandSearch('Aloo')[0]).toBe('aloo');
  });
  it.each([
    ['aloo', 'potato'],
    ['pyaz', 'onion'],
    ['tamatar', 'tomato'],
    ['bhindi', 'okra'],
    ['gobi', 'cauliflower'],
    ['nimbu', 'lemon'],
    ['kela', 'banana'],
    ['palak', 'spinach'],
  ])('maps "%s" to "%s"', (q, en) => {
    expect(expandSearch(q)).toContain(en);
  });
  it('handles spelling variants', () => {
    expect(expandSearch('tamaatar')).toContain('tomato');
    expect(expandSearch('pyaaz')).toContain('onion');
  });
  it('handles partly typed words', () => {
    expect(expandSearch('tam')).toContain('tomato');
  });
  it('does not blow up on empty or odd input', () => {
    expect(expandSearch('   ')).toEqual([]);
    expect(expandSearch('!!')).toContain('!!');
  });
  it('normalizes', () => {
    expect(normalizeSearch('Khheera')).toBe(normalizeSearch('khira'));
  });
});
