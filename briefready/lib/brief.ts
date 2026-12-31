import { z } from 'zod';

// Every project should settle these decisions.
export const AREAS = ['Goal','Audience','Pages','Features','Content','Design','Deadline','Budget','Responsibilities','Definition of done'] as const;
const DELIVERABLE = ['Pages','Features','Content','Design','Deadline'];
export const VAGUE = ['modern','simple','asap','quickly','quick','soon','clean','nice','professional','user-friendly','attractive','basic','fast','etc','something like','same as'];

export const Point = z.object({
  area: z.string(),
  text: z.string(),
  status: z.enum(['Confirmed','Unclear','Missing','Check']),
  quote: z.string().default(''),
  question: z.string().default(''),
  priority: z.number().default(3),
  closes: z.array(z.string()).default([]),
});
export const Result = z.object({ points: z.array(Point), conflicts: z.array(z.string()).default([]) });
export type Point = z.infer<typeof Point> & { id?: string; by?: 'added' | 'edited' };

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
export const sentences = (s: string) => s.split(/(?<=[.!?])\s+|\n+/).map(x => x.trim()).filter(Boolean);
const has = (text: string, word: string) => new RegExp(`\\b${word}\\b`, 'i').test(text);
export const vagueWords = (s: string) => VAGUE.filter(w => has(s, w));
export const sentenceWith = (source: string, quote: string) => sentences(source).find(s => norm(s).includes(norm(quote))) ?? quote;

/** The quote must be real words from the message, not a fragment of a word. */
function evidence(quote: string, source: string) {
  const q = norm(quote);
  if (q.length < 3) return false;
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`, 'u').test(norm(source));
}

/** No evidence, no confirmation. */
export function verify(points: Point[], source: string): Point[] {
  return points.map((p, i) => {
    const out = { ...p, id: p.id ?? `p${Date.now()}-${i}` };
    if (p.status === 'Missing' || p.status === 'Check') return { ...out, quote: '' };
    const ask = (about: string) => p.question || `Can you confirm this: ${about}?`;
    if (!evidence(p.quote, source))
      return { ...out, status: 'Missing' as const, quote: '', question: ask(p.text), text: `${p.text} (no matching quote, please check)` };
    const context = sentences(source).filter(s => norm(s).includes(norm(p.quote))).map(norm).join(' ') || norm(p.quote);
    const weak = vagueWords(p.quote).length > 0
      || /\b(maybe|might|possibly|perhaps|later|eventually|if possible|no|not|never|without|don't|dont|doesn't|won't|can't)\b/.test(context);
    if (p.status === 'Confirmed' && weak) return { ...out, status: 'Unclear' as const, question: ask(p.text) };
    return out;
  });
}

export function fillGaps(points: Point[]): Point[] {
  const gaps = AREAS.filter(a => !points.some(p => p.area === a)).map(a => ({
    id: `gap-${a}`, area: a, text: `${a}: not stated`, status: 'Missing' as const, quote: '', closes: [],
    question: `Can you tell me about the ${a.toLowerCase()}?`, priority: ['Goal','Features','Deadline'].includes(a) ? 1 : 2,
  }));
  return [...points, ...gaps];
}

const ADMIN = /maint|ongoing|support|milestone|approv|sign.?off|accept|complet|finished|updates?\b|after (the )?launch/i;
const BRAND = /\b(logo|brand\w*)\b/i;

/** Ask only what is useful. Priority 1-2 is essential, 3 is optional. */
export function relevant(points: Point[], source: string): Point[] {
  const asked = ADMIN.test(source);
  const scoped = points.some(p => ['Pages', 'Features'].includes(p.area) && p.quote);
  return points
    .filter(p => asked || p.quote || !(['Responsibilities', 'Definition of done'].includes(p.area) || ADMIN.test(`${p.text} ${p.question}`)))
    .map(p => {
      if (p.status === 'Confirmed') return p;
      if (!asked && ADMIN.test(p.question)) return { ...p, question: '' };
      if (BRAND.test(`${p.text} ${p.question}`) && !BRAND.test(source)) return { ...p, priority: 3 };
      if (p.status === 'Missing' && scoped && ['Goal', 'Pages', 'Features'].includes(p.area)) return { ...p, question: '' };
      if (['Goal', 'Audience', 'Design'].includes(p.area)) return { ...p, priority: 3 };
      return { ...p, priority: Math.min(p.priority, 2) };
    });
}

/** Works without AI: flags vague words and lists decisions to check. */
export function fallback(source: string) {
  const vague: Point[] = vagueWords(source).map(w => ({
    id: `v-${w}`, area: 'Wording', text: `"${w}" is open to interpretation`, status: 'Unclear', quote: w, closes: [],
    question: `What do you mean by "${w}"?`, priority: 1,
  }));
  const check: Point[] = AREAS.filter(a => ADMIN.test(source) || !['Responsibilities', 'Definition of done'].includes(a)).map(a => ({
    id: `c-${a}`, area: a, text: `${a}: please check the message`, status: 'Check', quote: '', closes: [],
    question: `Can you confirm the ${a.toLowerCase()}?`, priority: ['Goal', 'Audience', 'Design'].includes(a) ? 3 : 2,
  }));
  return { points: [...vague, ...check], conflicts: [] as string[] };
}

export function unlinked(source: string, points: Point[]) {
  const quotes = points.map(p => norm(p.quote)).filter(Boolean);
  return sentences(source).filter(s => !quotes.some(q => norm(s).includes(q) || q.includes(norm(s))));
}

const line = (p: Point) => `${p.text}${p.by === 'added' ? ' (added by me)' : ''}`;
export function briefText(points: Point[]) {
  const ok = points.filter(p => p.status === 'Confirmed' || p.by === 'added');
  const open = points.filter(p => !ok.includes(p));
  return `PROJECT BRIEF (draft)\n\nConfirmed or added\n${ok.map(p => `- ${p.area}: ${line(p)}`).join('\n') || '- Nothing yet'}\n\nTo be confirmed\n${open.map(p => `- ${p.area}: ${p.text.replace(`${p.area}: `, '')}`).join('\n') || '- Nothing'}`;
}
export function checklist(points: Point[]) {
  return points.filter(p => DELIVERABLE.includes(p.area))
    .map(p => `[ ] ${p.status === 'Confirmed' || p.by === 'added' ? line(p) : `${p.area}: To be confirmed`}`)
    .filter((v, i, a) => a.indexOf(v) === i).join('\n');
}
export function questions(points: Point[]) {
  const open = points.filter(p => p.status !== 'Confirmed' && p.by !== 'added')
    .sort((a, b) => a.priority - b.priority).map(p => p.question.trim()).filter(Boolean);
  return [...new Set(open)];
}
export function questionText(points: Point[]) {
  const optional = new Set(questions(points.filter(p => p.priority >= 3)));
  const all = questions(points);
  const list = (title: string, qs: string[]) => qs.length ? `${title}\n${qs.map((q, i) => `${i + 1}. ${q}`).join('\n')}` : '';
  return [list('Essential', all.filter(q => !optional.has(q))), list('Optional', all.filter(q => optional.has(q)))].filter(Boolean).join('\n\n');
}