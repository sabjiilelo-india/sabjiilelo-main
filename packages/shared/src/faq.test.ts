import { describe, expect, it } from 'vitest';
import { searchFaq } from './content';

const CHANGE_Q = 'Can I change or cancel my order?';

describe('searchFaq', () => {
  it.each(['Change in Order', 'Modify Order', 'Cancel Order', 'Edit Order', 'Order Modification'])('finds the change/cancel FAQ for "%s"', (q) => {
    const qs = searchFaq(q).flatMap((s) => s.items.map((i) => i.q));
    expect(qs).toContain(CHANGE_Q);
  });

  it('returns everything for an empty query', () => {
    expect(searchFaq('  ').length).toBeGreaterThan(1);
  });

  it('returns nothing for gibberish', () => {
    expect(searchFaq('zzzqqq')).toEqual([]);
  });

  it('still finds plain wording', () => {
    expect(searchFaq('refund').flatMap((s) => s.items.map((i) => i.q))).toContain('How long do refunds take?');
  });
});
