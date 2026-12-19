# Local Connect — Local Services Marketplace

**Local Connect** is a production-ready, full-stack local services marketplace built for Bhopal and tier-2/tier-3 Indian cities, connecting customers with verified local professionals across everyday categories (Electricians, Plumbers, Home Cleaning, AC Repair, Carpentry, Tutoring, Cooking, Beauty, Pandit & Event Services).

---

## Architecture & Tech Stack
- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, TanStack React Query, Lucide Icons. Supports English & Hindi (`EN / हिं`).
- **Backend (`backend/`)**: Node.js, Express.js, TypeScript, Zod validation, JWT + bcrypt authentication, Helmet, Rate Limiting, MongoDB Sanitization, XSS sanitization, Multer + Cloudinary, Nodemailer.
- **Database**: MongoDB Atlas + Mongoose (10 normalized models).
- **Payments**: Configurable Razorpay / PhonePe integration with server-side order creation, HMAC signature verification, and webhook verification.
- **AI Matchmaker**: Server-side LLM integration (Gemini / OpenAI) with deterministic NLP fallback that queries live approved providers from MongoDB.

---

## Project Structure
```
local-connect/
├── frontend/          # Independent React + Vite SPA (Vercel)
├── backend/           # Independent Express + TypeScript API (Render/Railway)
├── docs/
│   ├── API.md         # REST API endpoint reference
│   ├── DATABASE.md    # MongoDB schema & indexing documentation
│   └── DEPLOYMENT.md  # Vercel + Render + Atlas + Cloudinary guide
├── .gitignore
└── package.json
```

---

## Quick Local Setup

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in both `backend/` and `frontend/`:
- `backend/.env` — Configure `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional Cloudinary / Razorpay / Gemini / SMTP keys.
- `frontend/.env` — Set `VITE_API_URL=http://localhost:5000/api`.

### 3. Seed Categories & Admin Account
```bash
npm --prefix backend run seed
```

### 4. Run Development Servers
In two terminals:
```bash
npm run dev:backend
npm run dev:frontend
```

### 5. Run Tests & Production Builds
```bash
npm run build
npm test
```

---

## External Accounts & Credentials Required for Full Production
1. **MongoDB Atlas** (`MONGODB_URI`) — Required for persistent database.
2. **Cloudinary** (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) — Required in production for image/document uploads (uses bounded inline data URI fallback in local dev if unset).
3. **Razorpay or PhonePe** (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` or PhonePe salt credentials) — Required for live checkout (test/sandbox mode works out of the box in dev/test).
4. **Google Gemini or OpenAI API Key** (`GEMINI_API_KEY` or `OPENAI_API_KEY`) — Optional; deterministic NLP keyword/location matching runs automatically when unset.
5. **SMTP Email Provider** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) — Required for delivering verification, password reset, and booking emails (logs safely to console in dev if unset).
6. **Vercel & Render/Railway** — Independent frontend & backend hosting.
