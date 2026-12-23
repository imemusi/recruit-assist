# recruit_assist

@AGENTS.md

AI follow-up assistant for students who meet recruiters at career fairs and networking events.

## Problem

After short conversations with recruiters, students struggle to send timely, personalized follow-ups. They forget who they spoke with, what was discussed and what they promised to send, so promising leads go cold.

## Current goal: a working prototype

The core loop, with a real database and backend:

1. The student logs in.
2. Right after a conversation, they record a short voice note.
3. The app transcribes it and extracts a structured contact.
4. The student reviews and edits the contact, then saves it to Supabase.
5. The app drafts a personalized follow-up email; the student copies it or opens it in their email app.
6. A dashboard lists contacts by follow-up date, with overdue ones highlighted.

Everything outside this loop is deliberately out of scope for now. Future work lives in `ROADMAP.md`: don't build it unless asked.

## Stack

- Next.js (App Router, TypeScript, Tailwind), no `src/` folder: `app/` and `lib/` are in the project root
- Supabase: Postgres and Auth
- OpenAI `gpt-transcribe` for speech-to-text
- Anthropic `claude-sonnet-5-5` for extraction and drafts
- Zod for schemas and validation
- Deployed on Vercel from GitHub `main`

## Layout

```
app/
  login/page.tsx           email login
  dashboard/page.tsx       contacts by follow-up date
  record/page.tsx          record, review, save
  api/capture/route.ts     audio -> contact (returns it, doesn't save)
  api/drafts/route.ts      saved contact -> follow-up draft
lib/
  ai.ts                    transcribe(), extractContact(), draft code
  supabase.ts              Supabase clients
scripts/
  extract-test.ts          CLI: audio or .txt -> transcript -> contact JSON
  samples/                 test recordings (gitignored: contain real names)
ROADMAP.md                 future plans, not in the prototype
```

## Data

One table for the prototype: `contacts`.

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key, default `gen_random_uuid()` |
| user_id | uuid | references `auth.users`, not null |
| name, company, role, email | text | nullable |
| topics | text[] | |
| promised_items | jsonb | `[{ item, due }]` |
| follow_up_by | date | nullable |
| summary | text | |
| transcript | text | the original voice note text |
| draft | text | nullable until generated |
| status | text | `new`, `draft_ready`, `sent`, `done` |
| created_at, updated_at | timestamptz | default `now()` |

Row-level security is on: each user can select, insert, update and delete only rows where `user_id = auth.uid()`. The table holds other people's details, so RLS is required, not optional.

## Commands

- `npm run dev`: local dev server
- `npm run build`: run before every push; catches what Vercel would
- `npm run extract -- <file>`: run the pipeline on an audio file or a saved `.txt` transcript

## Environment

Keys live in `.env.local` (gitignored) and in Vercel's Environment Variables:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`.
Only `NEXT_PUBLIC_` variables may reach the browser. Never put keys in code.

## Decisions already made

- `lib/ai.ts` is server-only: use it from scripts and API routes, never from client components.
- API clients are created lazily (on first use) so env vars are loaded first.
- Extraction uses Claude structured outputs: `messages.parse` with `output_config: { format: zodOutputFormat(ContactSchema) }`, then checks `stop_reason === "end_turn"` and reads `parsed_output`. Do not use forced `tool_choice`; this model rejects it.
- The prompt gives today's date and weekday (local time, not UTC) so relative dates like "by Friday" resolve correctly.
- The transcript is wrapped in `<transcript>` tags and treated as data, not instructions.
- Extraction must never invent details: unknown fields are `null`, and uncertain ones go in `needs_review`.
- `promised_items` are the student's commitments only.
- Every API route checks the Supabase session first and returns 401 without one. This also keeps strangers from running up API costs.
- `/api/capture` returns the contact for review; only the student's Save writes it to the database.
- Nothing is sent on the student's behalf: drafts are copied or opened in the student's own email app.
- Mobile web app, no native app.

## Conventions

- Brief one-line comments; no long explanations in code.
- Keep each change small and working end to end before adding the next feature.
- Commit after each working step with a message that says what now works.
- Ask before adding a new dependency or a new service.

## Build stages (prototype)

1. Prove the AI pipeline. **(Done: transcription and structured-output extraction, checked on 4 sample notes.)**
2. Data and login: `contacts` table, RLS, Supabase email login, protected routes
3. Capture API: `/api/capture` with session check and file validation
4. Record and review page: MediaRecorder, loading state, editable form with `needs_review` highlighted, Save to Supabase
5. Follow-up drafts: `/api/drafts`, draft stored on the contact, Copy and Open in email, mark sent or done
6. Dashboard: contacts sorted by follow-up date, overdue highlighted, status shown
7. Deploy: Vercel with env vars, test the full loop on a phone, short README

The owner is learning as they build: explain changes briefly and prefer clear, simple code over clever code.
