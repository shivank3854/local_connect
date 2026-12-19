# Local Connect Database Architecture (MongoDB + Mongoose)

Local Connect uses 10 normalized Mongoose schemas with strict validation, indexes, timestamps, and referential integrity.

## 1. `Users` (`User.model.ts`)
- `fullName`, `email` (unique, lowercase), `phone` (10-digit Indian mobile), `password` (bcrypt hashed with salt 12, `select: false`)
- `role`: `'customer' | 'provider' | 'admin'`
- `profileImage`, `isEmailVerified`, `emailVerificationToken`, `passwordResetToken`, `isSuspended`, `preferredLanguage` (`'en' | 'hi'`)

## 2. `Addresses` (`Address.model.ts`)
- `userId` (ref `User`, indexed), `label`, `fullAddress`, `landmark`, `locality` (indexed), `city` (indexed), `state`, `pincode` (6-digit regex), `coordinates` (`lat`, `lng`), `isDefault`

## 3. `ServiceCategories` (`ServiceCategory.model.ts`)
- `name` (unique), `nameHi`, `slug` (unique), `description`, `icon`, `startingPrice`, `isPopular`, `isActive`, `displayOrder`

## 4. `Providers` (`Provider.model.ts`)
- `userId` (ref `User`, unique), `profession`, `categoryId` (ref `ServiceCategory`), `categorySlug`
- `experienceYears`, `skills[]`, `description`, `city`, `serviceAreas[]`, `basePrice`, `pricingUnit`
- `availability` (`days[]`, `slots[]`), `isAvailable`, `profileImage`, `portfolioImages[]`
- `verificationDocuments[]` (`docType`, `docNumberMasked`, `url`)
- `verificationStatus`: `'pending' | 'approved' | 'rejected' | 'suspended'`, `rejectionReason`, `approvedAt`, `approvedBy`
- Aggregated stats: `averageRating`, `totalReviews`, `totalBookings`, `completedBookings`, `totalEarnings`
- Indexes: compound index `{ city: 1, categorySlug: 1, verificationStatus: 1, isAvailable: 1 }`, text index on `profession`, `description`, `skills`, `city`, `serviceAreas`.

## 5. `Services` (`Service.model.ts`)
- `providerId` (ref `Provider`), `categoryId` (ref `ServiceCategory`), `title`, `description`, `price`, `pricingUnit`, `estimatedDurationMins`, `isActive`

## 6. `Bookings` (`Booking.model.ts`)
- `bookingCode` (unique `LC-YYYYMMDD-XXXX`), `customerId` (ref `User`), `providerId` (ref `Provider`), `serviceId` (ref `Service`), `categoryId` (ref `ServiceCategory`)
- `serviceTitle`, `scheduledDate` (`YYYY-MM-DD`), `timeSlot`, `addressSnapshot`, `requirements`
- `estimatedPrice`, `finalPrice`, `status` (`pending | accepted | rejected | confirmed | in_progress | completed | cancelled`), `paymentStatus`, `paymentId` (ref `Payment`), `hasReview`, `statusHistory[]`
- **Double-booking prevention**: Unique partial index on `{ providerId: 1, scheduledDate: 1, timeSlot: 1 }` for active statuses (`pending`, `accepted`, `confirmed`, `in_progress`).

## 7. `Reviews` (`Review.model.ts`)
- `bookingId` (ref `Booking`, unique — prevents duplicate reviews), `customerId` (ref `User`), `providerId` (ref `Provider`), `rating` (1–5), `comment`, `images[]`, `providerReply`, `isHiddenByAdmin`, `moderationNote`

## 8. `Payments` (`Payment.model.ts`)
- `transactionCode` (unique), `bookingId` (ref `Booking`), `customerId` (ref `User`), `providerId` (ref `Provider`)
- `gateway` (`'razorpay' | 'phonepe'`), `orderId` (unique), `gatewayPaymentId`, `signature`, `amount`, `currency` (`INR`), `method`, `status` (`created | authorized | captured | failed | refunded`), `refundId`, `refundAmount`, `refundStatus`, `paidAt`

## 9. `Notifications` (`Notification.model.ts`)
- `userId` (ref `User`), `title`, `message`, `type`, `relatedBookingId`, `actionUrl`, `isRead`
- Index: `{ userId: 1, isRead: 1, createdAt: -1 }`

## 10. `Admins` (`Admin.model.ts`)
- `userId` (ref `User`, unique), `permissions[]`, `department`, `lastLoginAt`, `provisionedBy`
