# BriefReady

BriefReady turns a client’s project request into an editable draft brief. It separates what is **Confirmed**, **Unclear** and **Missing**, so assumptions are not treated as agreement.

**Live demo:** [BriefReady](https://brief-ready-tan.vercel.app/)

**Rule: no evidence, no confirmation.**

Built by Malyala Varshitha (Team Vyntrix) for the HackTheFuture Hackathon.

## What you can do
1. Paste a client’s message (up to 5,000 characters) or click **Use sample**.
2. Click **Analyse message**.
3. See how many points are Confirmed, Unclear and Missing. Click a count to see only those points; click it again to see all.
4. In **Review**, compare each point with the original words. Click “Client wrote” to highlight the quote.
5. Check the lists of vague words, possible conflicts and sentences not linked to any point.
6. Edit, add or delete points. Manual changes are marked.
7. Open **Brief**, **Checklist** or **Questions** and copy the result. Questions are grouped into Essential and Optional.
8. In **Client reply**, paste the answer (up to 3,000 characters), then approve or reject each proposed change.

The draft is saved in your browser. **Clear** removes it.

## How it works
`Browser → Next.js server route → Gemini API → format and quote checks → user review`

- A quoted phrase must appear in the client’s text, otherwise the point is not accepted as Confirmed.
- Vague, negated or “maybe” wording is downgraded to Unclear.
- A point without a quote cannot be set to Confirmed by hand.
- Routine maintenance and sign-off questions are left out unless the message raises them.
- If the AI is unavailable, a basic check flags vague words and lists decisions to review.

## Technology
Next.js, TypeScript, Tailwind CSS, Zod, Vitest, Google Gemini API (`gemini-3.5-flash-lite`, backup `gemini-3.1-flash-lite`), browser local storage, Vercel. There is no database and there are no user accounts.

## Project files
| File | Purpose |
| --- | --- |
| `app/page.tsx` | Screens and user actions |
| `app/api/analyse/route.ts` | AI request, limits and error handling |
| `lib/brief.ts` | Quote checks, labels, questions, brief and checklist |
| `lib/brief.test.ts` | Automated tests |
| `app/globals.css` | Styling |

## Run it
You need Node.js 20.9 or newer and a Gemini API key.

```bash
npm install
cp .env.example .env.local    # Windows: copy .env.example .env.local
npm run dev
```

Set these in `.env.local`, then open http://localhost:3000.

```
GEMINI_API_KEY=your_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Run the tests with `npm test` and a production build with `npm run build`.

## Deploy on Vercel
Import the repository, set **Root Directory** to `briefready`, add the two variables above and deploy.

## Privacy and security
- Messages are sent to an outside AI service (Google Gemini). On the free tier, submitted text may be used and reviewed. Do not paste private details.
- The server does not log request text. The API key stays on the server and is not committed.
- Requests are length-limited and rate-limited (10 a minute per address, per server instance).

## Known limitations
- A quote check proves words exist, not that they were understood correctly.
- Labels and questions can vary between runs.
- Vague words are listed, not highlighted in the message.
- Without AI there is no reply update or conflict detection.
- Formal phone, keyboard and user testing are not complete.

## Planned for Round 3
1. **“Was this agreed?” checker:** test a disputed claim against the request and replies.
2. **Telugu, Hindi and mixed-language requests.**
3. **Evidence map:** colour highlights on the original message, linked to points.

## Later
A secure database with accounts and saved history, client confirmation, and scope change tracking.

## AI disclosure
AI assistance (Claude) generated the starter code and fixes and helped draft the documentation. I chose the features and design direction, ran and tried the app, pushed the code and deployed it.
