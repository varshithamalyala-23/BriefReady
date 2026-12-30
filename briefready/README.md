# BriefReady
Turns a client's message into a checkable project brief. Rule: no evidence, no confirmation.

## Run
    npm install
    copy .env.example .env.local   (Mac/Linux: cp)   then add your GEMINI_API_KEY
    npm run dev                    open http://localhost:3000
    npm test

## Deploy
Push to GitHub, import the repository in Vercel, add GEMINI_API_KEY under Environment Variables, deploy.

## How it works
- app/page.tsx: screens (input, review, edit, checklist, questions, reply update)
- app/api/analyse/route.ts: calls Gemini; the key stays on the server; request text is not logged
- lib/brief.ts: quote check, vague words, unlinked sentences, AI-free fallback

## Limitations
A quote check proves words exist, not that they were understood. The rate limit is per server instance.
The free Gemini tier may use and review submitted text. Use made-up requests when testing.

## AI disclosure
The starter code was generated with AI assistance (Claude). Later AI-assisted fixes: stricter quote checks, clearer questions, and reply updates that close answered points.
