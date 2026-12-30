# Security Specification — PraiseTechzw Admin Dashboard

## Data Invariants
1. **Default Deny**: All unknown Firestore paths are denied by the leading catch-all rule.
2. **Verified Admin RBAC**: Admin access requires a verified Google email matching the bootstrapped owner email (`praisetechzw04@gmail.com` with `email_verified == true`) OR an existing document at `/admins/{request.auth.uid}`.
3. **PII Isolation**: `/projectBriefs` contains client emails and phone numbers. Public visitors may only `create` a new brief with `status == 'new'`, `priority == 'normal'`, `adminNotes == ''`, and server `request.time` timestamps. Only verified admins may `get`, `list`, `update`, or `delete` briefs.
4. **Portfolio Projects Visibility**: `/managedProjects` allows public reads strictly when `resource.data.published == true`. Drafts and all writes are strictly admin-only.
5. **Immutable Audit Trail**: `/activityLogs` entries are admin-only and immutable after creation (no `update`).
6. **Strict Bounds & Keys**: Every write validates required/allowed keys (`hasAll` + `hasOnly`), type safety, string lengths, bounded arrays, and valid document IDs (`^[a-zA-Z0-9_\-]+$`).

## Dirty Dozen Adversarial Payloads (all MUST return PERMISSION_DENIED)
1. Unauthenticated `list` on `/projectBriefs` (PII scraping).
2. Non-admin signed-in `get` on `/projectBriefs/{id}` (PII leak).
3. Spoofed admin email with `email_verified: false` reading `/projectBriefs`.
4. Public brief `create` with `status: "completed"` (state shortcutting).
5. Public brief `create` with `priority: "urgent"` (privilege escalation).
6. Public brief `create` with ghost field `{ isAdmin: true }` (shadow field injection).
7. Public brief `create` with forged past timestamp `createdAt: "2020-01-01"` (temporal integrity).
8. Public brief `create` with 5000-character `summary` (resource exhaustion).
9. Brief `create` with invalid document ID containing spaces or > 128 chars (ID poisoning).
10. Brief `create` with `features` array containing 25 items (unbounded array).
11. Non-admin `create` on `/admins/{uid}` (self-assigned admin role escalation).
12. Non-admin `list` on `/managedProjects` where `published == false` (draft exposure).
