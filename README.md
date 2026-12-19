# Workpage

A schedule-based task manager that solves a problem most to-do list apps ignore: **losing track of which subject a task belongs to.**

🔗 **Live Demo:** [https://workpage-zeta.vercel.app]
📂 **Repo:** [https://github.com/ArtWarakorn/workpage]

---

## 💡 The Problem

Generic to-do list apps let you dump tasks into one big list. When you're juggling multiple subjects, that quickly becomes confusing — you write down "finish assignment 3" and a week later have no idea which class it was for.

## ✅ The Solution

Workpage starts with your **class schedule**, not a blank task list. Every task you add is created by clicking directly into a scheduled class, so it's automatically tied to that subject. No mislabeling, no guessing — your workload is organized by class from the moment you create it.

**Core features:**
- 📅 Build a personal class schedule (day/time/subject)
- ✏️ Click into any scheduled class to add tasks or assignments for it
- 📋 View tasks grouped clearly by subject — no more mixed, ambiguous to-do lists
- ☁️ Data synced and persisted per user via Supabase

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Language | TypeScript (strict) |
| Frontend | Next.js, React, Tailwind CSS v4 |
| Backend | Next.js (API routes) |
| Database | Supabase (PostgreSQL) |
| Auth | Server-side sessions, bcrypt (see SECURITY.md) |
| Hosting | Vercel |

Fully deployed on a free-tier stack — no paid infrastructure required to run or extend.

## 📁 Project Structure

```text
app/                         Next.js routes, layouts, and global theme
app/api/                     API route handlers
app/admin/                   Admin pages (role = admin only)
app/dashboard/               Dashboard route and its private UI components
app/dashboard/detail/[subjectId]/
                             Subject detail route and its private UI components
components/ui/               Shared UI primitives (button, field, modal, ...)
components/notifications/    Shared notification UI
components/home/             Home page demo
lib/                         Shared utilities, session checks, and Supabase client
types/                       Database schema and model types
```

Route-specific components live in `_components/` folders so they stay close to
their pages without becoming routes. Shared UI belongs under `components/`.

## 🖼️ Screenshots

> _Add 2–3 screenshots or a short GIF here showing: (1) the schedule view, (2) clicking into a class to add a task, (3) the subject-grouped task list._

## 🚀 Getting Started (Local Setup)

```bash
# Clone the repo
git clone https://github.com/ArtWarakorn/workpage
cd workpage

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your Supabase URL, service role key, and ENCRYPT_SECRET to .env.local

# Run database.db, then supabase/migrations/*.sql, in the Supabase SQL Editor
# Then add "workpage" to Exposed schemas in Project Settings > API

# Create the profile image bucket (first time only)
npm run create-bucket

# Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view it locally.

### Environment Variables

```
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
ENCRYPT_SECRET=random_32_byte_hex

# Optional: push notifications (run supabase/migrations/20261218000000_push_notifications.sql first)
VAPID_PUBLIC_KEY=    # npx web-push generate-vapid-keys
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:you@example.com
CRON_SECRET=random_32_byte_hex   # Vercel Cron sends it to /api/cron/reminders
```

## 🗺️ Roadmap / Ideas for Future Improvement

- [x] Due date reminders / notifications (Web Push, daily between 07:00 and 08:00 Thai time)
- [x] Mark tasks complete + progress tracking per subject
- [ ] Weekly/monthly workload overview
- [ ] Mobile-optimized UI polish
- [ ] Export schedule/tasks to calendar (Google Calendar sync)

## 👤 Author

Built by **[Warakorn junsongnean]** — student & developer, currently focused on full-stack web development.
