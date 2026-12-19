# Local Connect REST API Documentation

Base URL (Local): `http://localhost:5000/api`  
Base URL (Production): `https://<your-backend-domain>/api`

All protected endpoints expect `Authorization: Bearer <jwt_token>` (or `lc_token` HTTP-only cookie).

---

## 1. Health Check
- `GET /api/health` — Returns API status, uptime, and MongoDB connection health (`200` when connected, `503` when degraded).

---

## 2. Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new customer (`fullName`, `email`, `phone`, `password`, `confirmPassword`) |
| POST | `/api/auth/login` | Public | Login with `email` & `password` (returns JWT + user + provider if applicable) |
| POST | `/api/auth/logout` | Public | Clears auth cookie |
| GET | `/api/auth/me` | Protected | Returns current user & provider profile |
| POST | `/api/auth/verify-email` | Public | Verifies email with `token` |
| POST | `/api/auth/resend-verification` | Protected | Resends email verification link |
| POST | `/api/auth/forgot-password` | Public | Sends password reset link |
| POST | `/api/auth/reset-password` | Public | Resets password with `token`, `password`, `confirmPassword` |
| PATCH | `/api/auth/profile` | Protected | Updates `fullName`, `phone`, `preferredLanguage`, `profileImage` |
| POST | `/api/auth/profile/image` | Protected | Uploads profile image (`multipart/form-data`, field `image`) |
| PATCH | `/api/auth/change-password` | Protected | Changes account password |

---

## 3. Customer Saved Addresses (`/api/addresses`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/addresses` | Protected | List saved addresses for authenticated user |
| POST | `/api/addresses` | Protected | Create a new saved address |
| PATCH | `/api/addresses/:id` | Protected | Update saved address |
| DELETE | `/api/addresses/:id` | Protected | Delete saved address |

---

## 4. Service Categories (`/api/categories`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/categories` | Public | List active service categories with approved provider counts |
| GET | `/api/categories/:slug` | Public | Get category details by slug |

---

## 5. Service Providers (`/api/providers`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/providers/register` | Public | Register a provider account & submit onboarding profile (`pending` approval) |
| GET | `/api/providers` | Public | Search & filter `approved` providers (`category`, `city`, `locality`, `search`, `minPrice`, `maxPrice`, `minRating`, `available`, `sort`, `page`, `limit`) |
| GET | `/api/providers/:id` | Optional | Get provider public profile, offered services, and visible reviews |
| GET | `/api/providers/me/profile` | Provider | Get own provider profile & services |
| GET | `/api/providers/me/dashboard` | Provider | Get dashboard stats, bookings, reviews, services & payments |
| PATCH | `/api/providers/me/profile` | Provider | Update own provider profile & pricing |
| PATCH | `/api/providers/me/availability` | Provider | Toggle availability or update days/slots |
| POST | `/api/providers/me/media` | Provider | Upload portfolio or verification documents (`files`) |
| POST | `/api/providers/me/services` | Provider | Add a new service offering |
| PATCH | `/api/providers/me/services/:serviceId` | Provider | Update own service offering |
| DELETE | `/api/providers/me/services/:serviceId` | Provider | Delete own service offering |

---

## 6. Bookings (`/api/bookings`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/bookings/availability/:providerId?date=YYYY-MM-DD` | Public | Check configured & already-booked slots for a date |
| POST | `/api/bookings` | Protected | Create booking (prevents double-booking active slots) |
| GET | `/api/bookings/my` | Protected | List bookings for authenticated customer or provider |
| GET | `/api/bookings/:id` | Protected | Get single booking details (owner or admin only) |
| PATCH | `/api/bookings/:id/status` | Protected | Update status (`accepted`, `rejected`, `confirmed`, `in_progress`, `completed`, `cancelled`) |

---

## 7. Reviews & Ratings (`/api/reviews`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/reviews/public/recent` | Public | Fetch recent visible positive reviews for homepage testimonials |
| GET | `/api/reviews/provider/:providerId` | Public | Fetch visible reviews for a provider |
| GET | `/api/reviews/my` | Protected | Fetch reviews authored by current customer |
| POST | `/api/reviews` | Customer | Submit review for a `completed` booking (1 per booking) |
| PATCH | `/api/reviews/:id/reply` | Provider | Post provider reply to a review |

---

## 8. Notifications (`/api/notifications`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/notifications` | Protected | Fetch user notifications & unread count |
| PATCH | `/api/notifications/:id/read` | Protected | Mark single notification as read |
| PATCH | `/api/notifications/read-all` | Protected | Mark all notifications as read |

---

## 9. AI Service Suggestion (`/api/ai`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/ai/suggest` | Public | Analyze natural language problem (`query`, optional `city`, `locality`) and return matching verified DB providers + explanations |

---

## 10. Payments (`/api/payments`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/payments/create-order` | Protected | Create server-side Razorpay or PhonePe order for a booking |
| POST | `/api/payments/verify` | Protected | Verify cryptographic payment signature (`orderId`, `paymentId`, `signature`) |
| POST | `/api/payments/sandbox-checkout` | Protected | Execute sandbox payment with real server HMAC verification (disabled in live production) |
| POST | `/api/payments/webhook/razorpay` | Webhook Sig | Handle Razorpay webhook events verified via `X-Razorpay-Signature` |
| GET | `/api/payments/my` | Protected | List payment history for customer or provider |
| POST | `/api/payments/:id/refund` | Protected | Initiate refund for captured payment |

---

## 11. Admin Dashboard (`/api/admin`)
All endpoints require `role === 'admin'`.
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/analytics` | Platform totals, revenue, category breakdown, recent bookings |
| GET | `/api/admin/users` | List & search users |
| PATCH | `/api/admin/users/:id/suspend` | Suspend or reinstate user account |
| GET | `/api/admin/providers` | List all providers by verification status |
| PATCH | `/api/admin/providers/:id/review` | Approve, reject, or suspend a provider application |
| POST | `/api/admin/categories` | Create service category |
| PATCH | `/api/admin/categories/:id` | Update service category |
| DELETE | `/api/admin/categories/:id` | Delete or deactivate service category |
| GET | `/api/admin/bookings` | List all platform bookings |
| GET | `/api/admin/payments` | Monitor all payment transactions |
| GET | `/api/admin/reviews` | List all customer reviews |
| PATCH | `/api/admin/reviews/:id/moderate` | Hide or restore a review and recalculate provider rating |
