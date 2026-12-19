# Local Connect Deployment Guide

Local Connect is architected as two independent deployable services:
- **Frontend**: Static React + Vite SPA deployed on **Vercel**.
- **Backend**: Persistent Node.js + Express + TypeScript REST API deployed on **Render** or **Railway**.
- **Database**: **MongoDB Atlas**.
- **Media Storage**: **Cloudinary**.

---

## 1. MongoDB Atlas Setup
1. Create a cluster in [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user with read/write permissions.
3. Add Network Access IP allowlist (e.g., `0.0.0.0/0` for Render/Railway dynamic egress IPs, or static outbound IPs if using a private tier).
4. Copy the connection string:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/local-connect?retryWrites=true&w=majority`

---

## 2. Cloudinary Setup
1. Create a [Cloudinary](https://cloudinary.com/) account.
2. Note your `Cloud Name`, `API Key`, and `API Secret` from the Dashboard.

---

## 3. Backend Deployment (Render or Railway)
1. Push the repository to GitHub.
2. Create a new **Web Service** pointing to `backend/` (Root Directory: `backend`).
3. Configure Build & Start commands:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Set required Environment Variables (never commit `.env`):
   - `NODE_ENV=production`
   - `PORT=5000` (Render sets `PORT` automatically)
   - `MONGODB_URI=<your MongoDB Atlas URI>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `ALLOWED_ORIGINS=https://<your-vercel-app>.vercel.app`
   - `JWT_SECRET=<strong 64+ char random string>`
   - `JWT_REFRESH_SECRET=<strong 64+ char random string>`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `PAYMENT_GATEWAY=razorpay`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `AI_PROVIDER=gemini` and `GEMINI_API_KEY` (or `OPENAI_API_KEY`)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`
5. Seed initial categories and admin account once deployed:
   Run `npm run seed` in the Render/Railway shell (or locally with `MONGODB_URI` pointing to Atlas).
6. Verify deployment by opening `https://<your-backend>.onrender.com/api/health`.

---

## 4. Frontend Deployment (Vercel)
1. Import the repository in [Vercel](https://vercel.com/).
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite**
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Set Environment Variables in Vercel:
   - `VITE_API_URL=https://<your-backend>.onrender.com/api`
   - `VITE_RAZORPAY_KEY_ID=<your Razorpay Key ID>`
   - `VITE_APP_NAME=Local Connect`
5. Deploy! `frontend/vercel.json` is already configured to rewrite SPA routes to `/index.html`.
6. Ensure `CLIENT_URL` and `ALLOWED_ORIGINS` on the backend match your final Vercel domain (including custom domains if added).

---

## 5. Payment Webhooks (Razorpay)
In the Razorpay Dashboard → **Webhooks**:
- Webhook URL: `https://<your-backend>.onrender.com/api/payments/webhook/razorpay`
- Secret: Set the exact value of `RAZORPAY_WEBHOOK_SECRET`.
- Active Events: `payment.captured`, `payment.failed`.
