# maak — معك

The accountability system. You commit. maak watches — passively — and makes
breaking your word expensive.

maak does **not** plan your life. Commitments come from you (declared once,
or a task due today), your calendar, and habits maak observed you already
doing and you chose to recognize. The app's job: verify with evidence,
understand context (a dentist appointment over your gym slot = displaced,
not broken — and if you hit the gym at 8:35 PM it's KEPT, zero taps),
confront you only on unexplained misses, and keep the permanent record.

## Run it

```bash
npm install
npm run dev        # → http://localhost:3000
```

PWA — Add to Home Screen works on a phone.

## The model

- **Commitment** — declared / calendar / learned / prayer. Timed blocks or
  due-today tasks. Optional stakes: SAR pledge, partner notification,
  escalating debt.
- **Verification** — passive first: motion, geofence, stillness, meeting
  bot. Manual tap only where sensors can't see. Solid = confirmed evidence,
  dashed = inferred. Always.
- **Displacement** — a miss with a visible reason (calendar + location
  evidence) never breaks anything; the day window stays open.
- **Confrontation** — an unexplained miss has three exits, all on the
  record: excuse (logged verbatim), debt (escalating minutes owed), accept
  (stake fires: pledge owed, partner drafted).
- **The record** — every edit, excuse, debt, pledge, adoption is a ledger
  entry. Discipline rank (Drifting → Holding → Steady → Committed → Iron)
  computes from the trailing 28 days and is held down by open debts.
- **The learner** — maak notices recurring behavior and proposes it as a
  commitment. One tap adopts. It never adopts on its own.

## What's real vs simulated

All data flows through adapter interfaces (`src/lib/providers/types.ts`) —
calendar, biometrics, signals, history each have one mock implementation
today (a deterministic simulated life in Riyadh). Real sources slot in
behind the same interfaces with zero UI changes. The engines (verification,
displacement, patterns, rank) are real code — swap the data, keep the math.
Prayer times are already real (`adhan`, Umm al-Qura). The sim-day scrubber
(clock pill) exists only until real sources connect.

## Persistence

Default: this device (localStorage). Cloud: create a Supabase project, run
`supabase/migrations/0001_state.sql`, enable anonymous sign-ins, set the
two env vars from `.env.example`. Same interface, RLS on.

## Deploy

```bash
npx vercel
```

## Claims boundary (copy law)

- WhatsApp/DM content: impossible forever (E2EE) — notification metadata
  only. iPhone usage: on-device only, permanent Apple restriction.
- In-person attendance: inferred, never certain. Bot-covered calls and your
  own taps are the only "confirmed".
- "Near-zero input", never "zero input".
- The maak watch: concept, phase two. Phase one is app + wearables you own.

## Stack

Next.js (App Router) · TypeScript · Tailwind v4 · framer-motion · zustand ·
adhan · Supabase (dormant until env vars) · hand-rolled kit
(`src/components/ui/kit.tsx`) on brand tokens (`src/app/globals.css`).
