# recruit_assist roadmap

Plans for after the prototype works. Nothing here is in scope until it's moved into `CLAUDE.md`'s build stages.

Each item lists why it matters, what it involves and a rough size, so you can pick the next one by value and effort.

## Next up

### 1. Scan a business card

**Why:** Recruiters hand out cards all the time. A photo of a card gives the exact spelling of a name, title, email and phone, which a voice note often gets wrong. Paired with a voice note, the card supplies the facts and the note supplies the conversation.

**How it works:**

1. On the record page, the student taps **Scan card**. A file input with `accept="image/*" capture="environment"` opens the phone's back camera, with no extra library.
2. The browser shrinks the photo (about 1600 px on the long side, JPEG) before upload, to keep it fast and under API limits.
3. `/api/scan-card` checks the session, then sends the image to Claude, which reads images directly, so no separate OCR service is needed. It uses the same structured-outputs approach as voice extraction, with a card schema.
4. The extracted fields go into the same review-and-edit form as voice notes. If the student also recorded a voice note, the card's fields fill in or correct the voice note's (card wins for name, title, email and phone; the voice note wins for topics, promises and follow-up date).
5. The student saves one combined contact.

**Card schema:** name, title, company, email, phone, website, LinkedIn URL, address, plus `needs_review` for anything blurry or cut off. Every field nullable; never guess a missing email from the name and company.

**Data changes:** add `phone`, `website` and `linkedin` columns to `contacts`, and a `source` column: `voice`, `card` or `both`.

**Privacy decision:** by default, don't keep the photo after extraction: it's personal data the app doesn't need. If keeping it turns out to be useful, store it in a private Supabase Storage bucket with access rules matching the table's RLS.

**Edge cases to test:** blurry or angled photos, glare, two-sided cards (allow a second photo), vertical cards, logos with stylized text, cards in other languages, a card with a QR code but little text, and several cards in one photo (ask for one at a time).

**Checking it works:** photograph 10 real or printed cards, write down the correct fields, and score how many fields come out exactly right. Add these to the eval set.

**Size:** about 1–2 days. It reuses the review form, the save path and the structured-outputs pattern.

### 2. Reminders by email

**Why:** The dashboard only helps if the student opens it. A reminder brings them back before the follow-up window closes.

**What it involves:** a Vercel Cron job that runs daily and finds contacts past `follow_up_by` with status `new` or `draft_ready`, then sends one summary email per student with Resend.

**Size:** about 1 day.

### 3. Eval set and accuracy score

**Why:** The strongest evidence that the AI works, and the best resume line.

**What it involves:** 30 labeled voice notes (and 10 cards, once scanning exists) in `evals/`, each with its expected JSON; a script that scores field-by-field accuracy; prompt changes checked against the score before they're kept.

**Size:** about 1–2 days, mostly recording and labeling.

## Later

### Public tap page and NFC

A `/u/[handle]` page with the student's resume and links, a "save contact" vCard, tap logging with an event tag (`?e=`), and a form where a recruiter can leave their details. NFC tags and QR codes just hold the page's URL. Needs a `profiles` table and a `taps` table. About 2 days.

### Ask your network

Questions like "Who mentioned Kubernetes?" or "Which recruiters asked for my resume?" answered from the student's own contacts. Embeddings per contact in pgvector, retrieval in `/api/ask`, and answers that show which contacts they came from. About 2 days.

### Events

Group contacts by event (a career fair, an info session), with per-event follow-up progress. Pairs well with the tap page's event tags.

### Real users

An actual event with 10–30 students: track contacts captured, follow-ups sent and how many went out within 48 hours, then interview 3–5 users and fix the top issues. This is what turns the project from a demo into a product.

## Ideas, not yet planned

- Send follow-ups from the app through the student's own Gmail or Outlook, with approval for each one
- Tailor the public page to the recruiter's company or role
- Export contacts to CSV or a spreadsheet
- Offline recording at venues with bad signal, uploaded when back online
