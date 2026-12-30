'use client';
import { useEffect, useState } from 'react';
import { AREAS, briefText, checklist, questions, sentenceWith, unlinked, vagueWords, type Point } from '@/lib/brief';

const EMPTY = { request: '', points: [] as Point[], conflicts: [] as string[], replies: [] as string[], fallback: false };
const SAMPLE = 'Hi, we need a simple website for our bakery before Diwali. It should show our menu and take orders. I’ll send photos.';

export default function Home() {
  const [s, setS] = useState(EMPTY);
  const [ready, setReady] = useState(false);
  const [reply, setReply] = useState('');
  const [proposed, setProposed] = useState<Point[]>([]);
  const [quote, setQuote] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [tab, setTab] = useState('Review');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    try { const d = localStorage.getItem('briefready'); if (d) setS({ ...EMPTY, ...JSON.parse(d) }); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem('briefready', JSON.stringify(s)); } catch {} }, [s, ready]);

  const source = [s.request, ...s.replies].join('\n');

  async function call(body: object) {
    setBusy(true); setNote('');
    try {
      const res = await fetch('/api/analyse', { method: 'POST', body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    } catch (e) { setNote(e instanceof Error ? e.message : 'Something went wrong. Try again.'); }
    finally { setBusy(false); }
  }
  async function analyse() {
    const d = await call({ request: s.request });
    if (d) { setS({ ...s, points: d.points, conflicts: d.conflicts, fallback: !!d.fallback, replies: [] }); setProposed([]); }
  }
  async function readReply() {
    const d = await call({ request: s.request, reply, points: s.points });
    if (d) { setProposed(d.points); setS({ ...s, conflicts: [...new Set([...s.conflicts, ...d.conflicts])] }); if (!d.points.length) setNote('The reply changes nothing.'); }
  }
  // Open points this answer settles. Confirmed and user-added points are never removed.
  const closed = (n: Point) => s.points.filter(p => p.id !== n.id && p.status !== 'Confirmed' && p.by !== 'added' && p.id && n.closes?.includes(p.id));
  function approve(n: Point) {
    const old = s.points.find(p => p.id === n.id);
    const replace = !!old && !(old.status === 'Confirmed' && n.status !== 'Confirmed');
    const next = { ...n, id: replace ? n.id : `r${Date.now()}`, closes: [] };
    const gone = closed(n);
    const kept = s.points.filter(p => !gone.includes(p));
    setS({ ...s, points: replace ? kept.map(p => p.id === n.id ? next : p) : [...kept, next], replies: s.replies.includes(reply) ? s.replies : [...s.replies, reply] });
    setProposed(proposed.filter(x => x !== n));
  }
  const change = (id: string | undefined, patch: Partial<Point>) => setS({ ...s, points: s.points.map(p => p.id === id ? { ...p, ...patch } : p) });
  const add = () => setS({ ...s, points: [...s.points, { id: `a${Date.now()}`, area: 'Features', text: '', status: 'Unclear', quote: '', question: '', priority: 2, closes: [], by: 'added' }] });
  const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); setNote('Copied.'); } catch { setNote('Copy failed. Select the text and copy it yourself.'); } };

  function original() {
    const plain = (t: string) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
    const i = quote ? plain(source).indexOf(plain(quote)) : -1;
    return i < 0 ? source : <>{source.slice(0, i)}<mark>{source.slice(i, i + quote.length)}</mark>{source.slice(i + quote.length)}</>;
  }
  const qs = questions(s.points);
  const has = s.points.length > 0;
  const loose = has && !s.fallback ? unlinked(source, s.points) : [];
  const vague = vagueWords(source);
  const outputs: Record<string, [string, string]> = {
    Brief: ['Project brief', briefText(s.points)],
    Checklist: ['Deliverables checklist', checklist(s.points)],
    Questions: ['Questions for the client', qs.map((q, i) => `${i + 1}. ${q}`).join('\n')],
  };
  const logo = (cls: string) => <span aria-hidden="true" className={`grid place-items-center bg-gradient-to-br from-[#4f6ef7] via-[#6d5ef7] to-[#1e1e21] italic text-white shadow-lg shadow-[#4f6ef7]/40 ${cls}`} style={{ fontFamily: '"Playfair Display", serif' }}>B</span>;

  return (
    <>
      <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Funnel+Display:wght@400;500;800&family=Playfair+Display:ital,wght@0,600;1,600&family=Space+Grotesk:wght@500;700&display=swap" />

      <header className="border-b border-[#c4c2bb]">
        <div className="wrap flex items-center justify-between gap-4 py-3">
          <a href="#top" className="flex items-center gap-3">{logo('h-14 w-14 rounded-2xl text-4xl')}<b className="text-[1.7rem] tracking-tight" style={{ fontFamily: '"Playfair Display", serif' }}>Brief<span className="blue italic">Ready</span></b></a>
          <nav className="hidden gap-10 text-[#66665f] md:flex"><a href="#how">How it works</a><a href="#why">Why BriefReady</a></nav>
          <a href="#input" className="pill !border-[#151517]">Start a brief ↗</a>
        </div>
      </header>

      <main id="top">
        <section className="relative flex min-h-[85vh] items-center">
          <div className="orb" aria-hidden="true" />
          <div className="wrap relative w-full">
            <p className="label mb-8 text-[#55554f]"><span className="dot" />Client clarity, without the guesswork</p>
            <h1 className="text-[clamp(3rem,8.4vw,5.8rem)] font-medium">Turn messy messages<br />into clear next steps.</h1>
            <p className="my-12 max-w-xl text-xl text-[#55554f]">BriefReady reads between the lines, so you can move from “what do they mean?” to “here’s what we’ll do.”</p>
            <a href="#input" className="inline-block border-b border-[#151517] pb-3 font-bold">Make sense of a message ↓</a>
          </div>
        </section>

        <div className="label overflow-hidden bg-[#151517] py-5 text-[#ebe9e2]" aria-hidden="true">
          <div className="ticker !text-base">
            {[0, 1].map(n => <div key={n} className="flex">{['Better briefs', 'Less back-and-forth', 'Clarity', 'Confidence', 'Better briefs', 'Less back-and-forth', 'Clarity', 'Confidence'].map((w, i) => <span key={i}>{w}<i>✳</i></span>)}</div>)}
          </div>
        </div>

        <section id="how" className="wrap pt-24">
          <p className="label blue mb-4">01 / How it works</p>
          <div className="mb-16 grid items-end gap-6 md:grid-cols-2">
            <h2 className="big">Three steps,<br /><span className="blue">no guesswork.</span></h2>
            <p className="max-w-sm text-lg text-[#66665f] md:justify-self-end">Start with the client’s own words, check what they really say, then ask about everything that is still open.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[['Paste', 'Add the client’s message.'], ['Check', 'See what is confirmed, unclear and missing, with their words.'], ['Ask', 'Copy the questions, then add their reply.']].map(([t, d]) => <div key={t} className="card"><h3 className="mb-3 text-3xl">{t}</h3><p className="text-[#66665f]">{d}</p></div>)}
          </div>
        </section>

        <section id="input" className="wrap py-24">
          <p className="label blue mb-4">02 / Your input</p>
          <div className="mb-16 grid items-end gap-6 md:grid-cols-2">
            <h2 className="big">Start with<br /><span className="blue">the raw stuff.</span></h2>
            <p className="max-w-sm text-lg text-[#66665f] md:justify-self-end">Paste the client message you’re circling around. We’ll surface what’s clear, what’s missing, and what to ask next.</p>
          </div>
          <div className="dark p-6 shadow-2xl shadow-black/10 sm:p-8">
            <label htmlFor="req" className="label mb-4 block !normal-case !tracking-normal">Client’s message</label>
            <textarea id="req" rows={8} maxLength={5000} placeholder="Paste an email, DM, or client note here…" value={s.request} onChange={e => { if (has && !confirm('Changing the message clears the review and your edits. Continue?')) return; setS({ ...EMPTY, request: e.target.value }); setProposed([]); setQuote(''); }} />
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-sm text-sm text-[#a5a49e]">Your message is sent to an outside AI service, which may use and review it. Remove names and private details before you begin.</p>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => setS({ ...EMPTY, request: SAMPLE })}>Use sample</button>
                <button onClick={() => { setS(EMPTY); setReply(''); setProposed([]); setQuote(''); }}>Clear</button>
                <button className="primary" disabled={busy || !s.request.trim()} onClick={analyse}>{busy ? 'Analysing…' : 'Analyse message ↗'}</button>
              </div>
            </div>
            <p role="status" className="mt-3 text-[#ceff75]">{note}</p>
          </div>
        </section>

        <section className="wrap pb-28">
          <p className="label blue mb-4">03 / Your readout</p>
          <div className="mb-16 flex flex-wrap items-center justify-between gap-4">
            <h2 className="big">The signal,<br /><span className="blue">made visible.</span></h2>
            <p className="label text-[#66665f]"><span className="dot" />{busy ? 'Reading…' : has ? 'Your readout is ready' : 'Ready when you are'}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[['Confirmed', '#ceff75'], ['Unclear', '#f5d14e'], ['Missing', '#ff8570']].map(([k, c]) => (
              <button key={k} aria-pressed={filter === k} disabled={!has} onClick={() => { setFilter(filter === k ? 'All' : k); setTab('Review'); }} className="!rounded-3xl !border-4 !p-8 text-left disabled:!opacity-100" style={{ background: c, borderColor: filter === k ? '#151517' : 'transparent' }}>
                <p className="display mb-10 text-7xl">{has ? s.points.filter(p => p.status === k).length : '—'}</p><p>{k}{filter === k && ' · showing only these'}</p>
              </button>
            ))}
          </div>
          <nav aria-label="Results" className="my-8 flex flex-wrap gap-3">
            {['Review', 'Brief', 'Checklist', 'Questions', 'Client reply'].map(t => <button key={t} className={tab === t ? 'on' : ''} aria-current={tab === t} onClick={() => setTab(t)}>{t}</button>)}
          </nav>
          {s.fallback && <p className="card mb-4">AI is unavailable. This is a basic check: please check each decision yourself.</p>}

          {!has && <div className="card"><p className="label blue mb-8">{tab} / A preview</p><p className="display max-w-3xl text-3xl">Your readout will land here with the calm, useful version of what the client is actually saying.</p></div>}

          {has && tab === 'Review' && <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
            <div className="card self-start lg:sticky lg:top-4">
              <p className="label blue mb-4">Original words</p>
              <p className="whitespace-pre-wrap text-lg">{original()}</p>
              {vague.length > 0 && <p className="mt-4 text-sm">Vague words: <b>{vague.join(', ')}</b></p>}
              {s.conflicts.length > 0 && <div className="mt-4 text-red-700"><b>Possible conflicts</b>{s.conflicts.map(c => <p key={c}>{c}</p>)}</div>}
              {loose.length > 0 && <div className="mt-4 text-sm"><b>Not linked to any point, please check</b>{loose.map(l => <p key={l}>• {l}</p>)}</div>}
            </div>
            <div>
              {filter !== 'All' && <p className="mb-4">Showing {filter} points only. <button onClick={() => setFilter('All')}>Show all</button></p>}
              {filter !== 'All' && !s.points.some(p => p.status === filter) && <p className="card mb-4">No {filter.toLowerCase()} points.</p>}
              {s.points.filter(p => filter === 'All' || p.status === filter).map(p => (
                <article key={p.id} className="card mb-4 !p-5" style={{ borderLeft: `10px solid ${p.status === 'Confirmed' ? '#ceff75' : p.status === 'Unclear' ? '#f5d14e' : p.status === 'Missing' ? '#ff8570' : '#a5a49e'}` }}>
                  <p className="label mb-3">{p.by === 'added' ? 'Added by you' : `${p.status}${p.by ? ' · edited by you' : ''}`}</p>
                  <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <select aria-label="Area" value={p.area} onChange={e => change(p.id, { area: e.target.value })}>{[...AREAS, 'Wording'].map(a => <option key={a}>{a}</option>)}</select>
                    <select aria-label="Label" value={p.status} onChange={e => change(p.id, { status: e.target.value as Point['status'] })}>{['Confirmed', 'Unclear', 'Missing', 'Check'].map(a => <option key={a} disabled={a === 'Confirmed' && (!p.quote || !!p.by)}>{a}</option>)}</select>
                    <button onClick={() => setS({ ...s, points: s.points.filter(x => x.id !== p.id) })}>Delete</button>
                  </div>
                  <textarea aria-label="Requirement" rows={2} value={p.text} onChange={e => change(p.id, { text: e.target.value, by: p.by ?? 'edited', ...(p.by !== 'added' && p.status === 'Confirmed' ? { status: 'Unclear' as const } : {}) })} />
                  {p.quote && <button className="mt-3 !rounded-xl text-left text-sm" onClick={() => setQuote(p.quote)}>Client wrote: “{sentenceWith(source, p.quote)}”</button>}
                  {p.status !== 'Confirmed' && <input aria-label="Question for client" className="mt-3" value={p.question} onChange={e => change(p.id, { question: e.target.value })} />}
                </article>
              ))}
              <button onClick={() => { setFilter('All'); add(); }}>+ Add a point</button>
            </div>
          </div>}

          {has && outputs[tab] && <div className="card">
            <p className="label blue mb-4">{outputs[tab][0]}</p>
            <pre className="mb-5 whitespace-pre-wrap font-[inherit] leading-7">{outputs[tab][1] || 'Nothing yet.'}</pre>
            <button className="primary" onClick={() => copy(outputs[tab][1])}>Copy</button>
          </div>}

          {has && tab === 'Client reply' && <div className="card">
            <p className="label blue mb-4">Client’s reply</p>
            <textarea aria-label="Client reply" rows={4} maxLength={3000} placeholder="Paste their answer here…" value={reply} onChange={e => { setReply(e.target.value); setProposed([]); }} />
            <button className="primary mt-4" disabled={busy || !reply.trim()} onClick={readReply}>{busy ? 'Reading…' : 'Propose changes'}</button>
            {proposed.map((n, i) => (
              <div key={i} className="mt-4 rounded-2xl bg-white p-4">
                <p><b>{n.area}, {n.status}:</b> {n.text}</p>
                {n.quote && <p className="text-sm text-[#66665f]">Reply says: “{n.quote}”</p>}
                <div className="mt-3 flex gap-2"><button className="primary" onClick={() => approve(n)}>Approve</button><button onClick={() => setProposed(proposed.filter(x => x !== n))}>Reject</button></div>
              </div>
            ))}
          </div>}
          <p role="status" className="mt-3 font-bold">{note}</p>
        </section>

        <section id="why" className="bg-[#151517] px-6 py-32 text-center text-[#ebe9e2]">
          {logo('mx-auto h-20 w-20 rounded-3xl text-5xl')}
          <h2 className="big mt-16">Reply with<br /><span className="text-[#ceff75]">your head clear.</span></h2>
          <p className="my-10 text-xl text-[#a5a49e]">Less decoding. More doing.</p>
          <p className="mx-auto mb-10 max-w-lg text-[#a5a49e]">No evidence, no confirmation: check every point against your client’s own words.</p>
          <a href="#input" className="inline-block border-b border-[#ebe9e2] pb-3 font-bold">Start another brief ↗</a>
        </section>
      </main>

      <footer className="label flex flex-wrap justify-between gap-3 border-t border-[#333] bg-[#151517] p-8 text-[#8a8983]">
        <span>© 2026 BriefReady</span><span>Made for keeping things clear.</span><span className="text-[#ceff75]">BR / 001</span>
      </footer>
    </>
  );
}
