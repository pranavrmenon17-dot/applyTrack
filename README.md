# ApplyTrack

**ApplyTrack** is a full-stack internship application and pipeline management platform built to streamline the job hunt. Instead of juggling messy spreadsheets, it helps students track applications across pipeline stages, manage interview rounds, set follow-up reminders, and organize recruiter contacts in one clean dashboard.

**Live Demo:** [apply-track-brown.vercel.app](https://vercel.app)

---

## Key Features
- **Application Pipeline:** Track applications visually across stages (Applied, Screening, Interviewing, Offer, Rejected).
- **Interview & Round Tracking:** Log upcoming interview rounds, dates, notes, and preparation checklists.
- **Contact Management:** Keep recruiter and hiring manager details tied directly to each application.
- **Reminders & Notifications:** Stay on top of follow-ups and deadlines with built-in notifications.
- **Authentication:** Secure user registration and login backed by JWT authentication.

---

## Tech Stack
- **Frontend:** React, TypeScript, Vite, Lucide Icons
- **Backend:** Node.js, Express
- **Database & ORM:** PostgreSQL (Neon), Prisma
- **Deployment:** Vercel (Frontend + Serverless API)

---

## Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd applyTrack
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/applytrack"
   PORT=3001
   JWT_SECRET="your-secret-key"
   ```

4. **Push the database schema & start the dev server:**
   ```bash
   npx prisma db push
   npm run dev
   ```
   The frontend will run on `http://localhost:5173` and the API on `http://localhost:3001`.
