# TrackTales Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Strict Ownership Isolation**: Every document under `/users/{userId}` and its subcollections (`adoptions`, `trackingLogs`, `stories`, `milestones`) belongs exclusively to `userId == request.auth.uid`, and writes require `request.auth.token.email_verified == true`.
2. **Master Gate Relational Integrity**: Subcollection documents (`trackingLogs`, `stories`, `milestones`) cannot be created unless their parent `/users/{userId}/adoptions/{adoptionId}` document exists and is owned by `request.auth.uid` with `status == 'active'`.
3. **Immutable Identity & Temporal Integrity**: `ownerId`, `adoptionId`, and `createdAt` are immutable after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
4. **Terminal State Locking**: Once an `AdoptedAnimal` transitions to `status: 'released'`, no further updates to that animal document are allowed. Once a `Milestone` transitions to `status: 'achieved'`, no further updates are allowed.
5. **Path & Payload Volumetric Bounds**: All document IDs must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string has explicit `.size()` bounds synchronized with `firebase-blueprint.json`, coordinates are clamped to valid WGS84 ranges (`latitude: -90..90`, `longitude: -180..180`), and health scores are clamped to `0..100`.
6. **Zero Shadow Fields**: Create operations require exact `hasAll` and `hasOnly` keys; update operations use named action branches with explicit `affectedKeys().hasOnly(...)` allowlists.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Cross-User Read/Write**: User B attempts to read or create `/users/userA/adoptions/adopt_1` with `{ "ownerId": "userA" }`.
2. **Identity Spoofing on Create**: User A attempts to create `/users/userA/adoptions/adopt_2` with `{ "ownerId": "userB" }`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to adopt an animal.
4. **Shadow / Ghost Field Injection**: User A creates an adoption with an extra field `{ "isAdmin": true }` or `{ "role": "moderator" }`.
5. **ID Poisoning**: User A attempts to create `/users/userA/adoptions/<200-char-invalid-id!@#>` violating `isValidId()`.
6. **Client Timestamp Forgery**: User A creates a tracking log with a backdated client timestamp (`createdAt != request.time`).
7. **Orphaned Subcollection Write**: User A creates `/users/userA/adoptions/nonexistent/trackingLogs/log_1` when parent adoption does not exist.
8. **Score Out-of-Bounds Poisoning**: User A sets `vitalityScore: 9999` or `latitude: 450` on a tracking update.
9. **Immutable Field Mutation**: User A updates `ownerId` or `createdAt` on an existing adoption.
10. **Terminal State Violation (Released Animal)**: User A tries to update `customName` or `vitalityScore` after setting `status: "released"`.
11. **Terminal State Violation (Achieved Milestone)**: User A tries to revert an `achieved` milestone back to `in_progress`.
12. **Blanket Unscoped List Attempt**: User B runs a list query against `/users/userA/adoptions`.
