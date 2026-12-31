import { describe, it, expect } from 'vitest';
import { verify, fallback, unlinked, checklist, relevant, fillGaps, questionText, type Point } from './brief';

const p = (quote: string, status: Point['status'] = 'Confirmed'): Point => ({ area: 'Features', text: 'x', status, quote, question: 'q', priority: 1, closes: [] });

describe('trust rules', () => {
  it('rejects an invented quote', () => expect(verify([p('online payment')], 'Please take orders.')[0].status).toBe('Missing'));
  it('keeps a real quote', () => expect(verify([p('take orders')], 'Please take orders.')[0].status).toBe('Confirmed'));
  it('treats maybe as unclear', () => expect(verify([p('booking page')], 'Maybe a booking page later.')[0].status).toBe('Unclear'));
  it('treats vague wording as unclear', () => expect(verify([p('modern website')], 'Build a modern website.')[0].status).toBe('Unclear'));
  it('fallback never claims Missing', () => expect(fallback('Simple site').points.some(x => x.status === 'Missing')).toBe(false));
  it('lists unlinked sentences', () => expect(unlinked('Take orders. Add a map.', [p('Take orders')])).toEqual(['Add a map.']));
  it('marks open items in the checklist', () => expect(checklist([p('', 'Missing')])).toContain('To be confirmed'));
  it('does not confirm a negated request', () => expect(verify([p('need a blog')], "We don't need a blog.")[0].status).toBe('Unclear'));
  it('does not confirm "later"', () => expect(verify([p('a logo')], 'Add a logo later.')[0].status).toBe('Unclear'));
  it('rejects a fragment as evidence', () => expect(verify([p('a')], 'We want a site.')[0].status).toBe('Missing'));
  it('always gives a downgraded point a question', () => expect(verify([{ ...p('invented'), question: '' }], 'Take orders.')[0].question).not.toBe(''));
});

it('confirms a clear one-word quote', () => expect(verify([p('photos')], 'I will send photos.')[0].status).toBe('Confirmed'));

describe('useful questions', () => {
  const site = 'We need a shop website with a product list. Maybe Cash on Delivery.';
  const out = relevant(fillGaps(verify([p('product list'), { ...p('Cash on Delivery'), question: 'Do you want Cash on Delivery?' }], site)), site);
  it('skips maintenance and completion topics', () => expect(out.some(x => ['Responsibilities', 'Definition of done'].includes(x.area))).toBe(false));
  it('keeps an undecided choice as essential', () => expect(questionText(out)).toMatch(/^Essential\n1\. Do you want Cash on Delivery/));
  it('marks design as optional', () => expect(out.find(x => x.area === 'Design')?.priority).toBe(3));
});
