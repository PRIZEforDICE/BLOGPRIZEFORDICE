# Security Specification — PRIZE FOR DICE CMS

## 1. Data Invariants
1. **Admin Authority**: Only Google-verified administrators (`privatekaweesak@gmail.com` or verified documents under `/admins/{uid}`) may create, modify, or delete site settings or articles.
2. **Draft Isolation**: Public visitors may only read `/articles/{articleId}` documents where `status == "published"` and `/siteSettings/main`. Draft articles (`status == "draft"`) are strictly restricted to authenticated verified admins.
3. **Immutable Audit Fields & Server Timestamps**: `createdAt` must equal `request.time` on creation and never change on update; `updatedAt` must equal `request.time` on every write. Document `id` and `uid` must match path IDs.
4. **Strict Payload Boundaries**: Every string, URL, boolean, array, and map field is bounded by `maxLength`, `enum`, `hasOnly`, and `affectedKeys().hasOnly()` to prevent shadow fields and payload bloat.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/siteSettings/main`.
2. Unauthenticated `get` or `list` on `/articles/{id}` where `status == "draft"`.
3. Non-admin authenticated user attempting to write `/admins/{theirUid}` with `role: "admin"` (self-assigned privilege escalation).
4. Spoofed token where `email == "privatekaweesak@gmail.com"` but `email_verified == false`.
5. Shadow field injection (`isSuperAdmin: true`) inside `/siteSettings/main` or `/articles/{id}`.
6. Oversized document ID (`> 128` chars or special characters like `../evil`) in `/articles/{articleId}`.
7. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time`.
8. Altering immutable `createdAt` or `id` on an `update` request to `/articles/{id}`.
9. Deleting `/siteSettings/main` or `/admins/{uid}`.
10. Setting `socialXUrl` to `javascript:alert(1)` (violates `^https://.*$` pattern).
11. Unbounded array (`tags.size() > 10` or `body.size() > 80`) or oversized string (`title.size() > 240`).
12. `allow list` scraping of `/siteSettings` collection (`list /siteSettings` denied).
