# Security Specification — Korsa VTC Storefront Platform (Commercial Edition)

## 1. Data Invariants
1. A `VtcStore` at `/stores/{storeId}` can only be created or modified by an authenticated, email-verified user whose `request.auth.uid == ownerId` and `storeId == request.auth.uid`. All branding, visual style, courier service toggles, pricing, policy, tip presets, and commercial SaaS fields are strictly allowlisted (`hasOnly`).
2. `VtcVehicle`, `VtcOffer`, `VtcAddon`, `VtcPromo`, `VtcClient`, and `VtcDriver` subcollections under `/stores/{storeId}` require the parent `/stores/{storeId}` document to exist (`isStoreOwner(storeId)`) for any mutation. `VtcClient` and `VtcDriver` reads (`get`, `list`) are strictly private to `isStoreOwner(storeId)`.
3. A `VtcBooking` at `/stores/{storeId}/bookings/{bookingId}` must reference an existing parent store and existing `vehicleId` in that store, with optional `serviceType` (`vtc_passenger` | `courier_express` | `courier_collect`), `assignedDriverId`/`assignedDriverName`, and bounded `tipEur`. Bookings can only be read (`get` / `list`) by the parent store owner or the passenger (`passengerUid == request.auth.uid`).
4. Once a `VtcBooking` reaches a terminal status (`completed` or `cancelled`), no further mutations are permitted.
5. `DriverPrivateInfo` at `/users/{userId}/private/{docId}` contains PII, legal company metadata (`companyName`, `evtcNumber`, `vatNumber`, `billingEmail`, `headquartersAddress`), and banking details (`iban`, `bic`, `bankAccountHolder`) and is strictly isolated to `request.auth.uid == userId`.
6. `ClientProfile` at `/users/{userId}/clientProfile/{docId}` (`docId == 'profile'`) isolates passenger contact details (`fullName`, `email`, `phone`, `favoriteAddress`, `preferredPayment`) strictly to `request.auth.uid == userId`.
7. `StoreSlug` at `/slugs/{slug}` maps a URL path `/c/{slug}` to `storeId` / `ownerId` with zero PII, writable only by the verified owner of `storeId` when the slug is unclaimed or already owned by them.
8. `createdAt`, `storeId`, and `ownerId` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Store Create**: `{ "ownerId": "victim_uid", ...validStore }` by `attacker_uid`.
2. **Shadow Field Injection on Store Create**: `{ ...validStore, "isVerifiedPartner": true }`.
3. **Invalid ID Poisoning on Path**: Writing to `/stores/${"a".repeat(200)}`.
4. **Unverified Email Write**: Creating a store or promo when `request.auth.token.email_verified == false`.
5. **Owner Mutation on Store Update**: Updating `ownerId` from `owner_uid` to `other_uid`.
6. **Temporal Forgery**: Setting `createdAt` or `updatedAt` to a past client timestamp instead of `request.time`.
7. **Orphaned Subresource Creation**: Creating `/stores/nonexistent/offers/off1` or `/addons/a1` without parent store.
8. **Array Poisoning on Store/Vehicle**: `{ ...validStore, "paymentMethods": ["1","2","3","4","5","6","7"] }` (> 6 items) or `{ ...validBooking, "selectedAddons": [123] }`.
9. **Unauthorized Booking List Scraping**: Third-party `list` on `/stores/owner_uid/bookings` without matching `ownerId` or `passengerUid`.
10. **Terminal Booking Tampering**: Updating `fareEur` or `status` on a booking whose existing `status == "completed"`.
11. **Cross-User PII Read**: Reading `/users/victim_uid/private/info` as `attacker_uid`.
12. **Type/Range Poisoning on Promo or Pricing**: Updating `nightSurchargePct` to `500` or `vatRatePct` to `-10`.
