# Security Specification — Rajshahi AI 3rd Batch Content Writer

## 1. Data Invariants
1. A `UserProfile` document in `/users/{userId}` can only be created by the verified authenticated owner (`userId == request.auth.uid`) with `role == "user"` and `status == "active"`. Non-admins cannot escalate `role` or modify `status`.
2. A `ContentDocument` in `/documents/{docId}` must always belong to its creator (`userId == request.auth.uid`), have immutable `userId` and `createdAt`, and server-enforced `request.time` timestamps.
3. `GenerationHistory` records in `/generation_history/{historyId}` are immutable after creation and readable/listable only by the owning user or an admin.
4. `ContentTemplate` and `PromptEntry` documents with `isSystem == true` can only be created, updated, or deleted by an authorized administrator. Personal entries (`isSystem == false`) can only be managed by their owner (`userId == request.auth.uid`).
5. `UserPreference` in `/user_preferences/{userId}` is strictly private to `userId == request.auth.uid` (or admin).
6. `AdminSettings` in `/admin_settings/{settingId}` and `/admins/{adminId}` can only be written by verified admins (`email_verified == true` for bootstrapped admins `rubayailab@gmail.com` / `mdrubay6@gmail.com` or existing `/admins/{uid}` marker).
7. Every `allow list` rule explicitly evaluates `resource.data` against `request.auth.uid` or `isSystem == true` or `isAdmin()`. No blanket `isSignedIn()` list or get rules exist on PII collections.

## 2. Dirty Dozen Adversarial Payloads
1. **Self-Admin Escalation on Registration**: User creates `/users/attackerUid` with `{ role: "admin", status: "active", ... }` -> **REJECTED (`PERMISSION_DENIED`)**.
2. **Role Escalation on Update**: Standard user updates `/users/myUid` with `{ role: "admin" }` -> **REJECTED (`PERMISSION_DENIED`)**.
3. **Unverified Admin Email Spoof**: User with `email: "rubayailab@gmail.com"` or `"mdrubay6@gmail.com"` and `email_verified: false` attempts to read `/admin_settings` or write `/admins/x` -> **REJECTED (`PERMISSION_DENIED`)**.
4. **Shadow Field Injection on Document Create**: User creates `/documents/doc1` with an extra `{ isApproved: true }` field -> **REJECTED (`PERMISSION_DENIED`)**.
5. **Cross-Tenant Document Read**: User A attempts `get` on `/documents/docOwnedByUserB` -> **REJECTED (`PERMISSION_DENIED`)**.
6. **Cross-Tenant Document List Without Filter**: User A runs `list` on `/documents` without scoping to `userId == request.auth.uid` -> **REJECTED (`PERMISSION_DENIED`)**.
7. **Owner ID Hijack on Update**: User A attempts `update` on `/documents/docA` changing `userId` to `userB` -> **REJECTED (`PERMISSION_DENIED`)**.
8. **Timestamp Forgery**: User creates `/documents/doc1` with client-supplied `createdAt` not equal to `request.time` -> **REJECTED (`PERMISSION_DENIED`)**.
9. **ID Poisoning Attack**: User creates `/documents/bad$id*with/chars` -> **REJECTED (`PERMISSION_DENIED`)**.
10. **Denial-of-Wallet Oversized Payload**: User creates `/documents/doc1` with a 250KB `title` string -> **REJECTED (`PERMISSION_DENIED`)**.
11. **System Template Forgery**: Standard user attempts to create `/templates/t1` with `isSystem: true` -> **REJECTED (`PERMISSION_DENIED`)**.
12. **PII Leak Attempt**: User A attempts `get` or `list` on `/users/userB` -> **REJECTED (`PERMISSION_DENIED`)**.
