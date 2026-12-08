# Firestore Security Rules Specification (Payload-First TDD)

## 1. Data Invariants
1. Only Firebase users with `request.auth != null && request.auth.token.email_verified == true` may access or mutate Firestore documents.
2. Only `foysalbhuiyan56@gmail.com` (`email_verified == true`) satisfies `isSuperAdmin()`.
3. A non-admin user can ONLY create their own `/users/{uid}` document with `role == 'Viewer'`, `isSuperAdmin == false`, `status == 'pending'`, and locked staff permissions (`action_delete_project == false && action_copy_code_share == false && tab_activity == false && tab_settings == false && action_upload == false && action_edit_design == false && action_download == false && tab_wing_website == false && tab_wing_social == false && tab_wing_branding == false && tab_wing_product == false`).
4. A non-admin user can NEVER elevate `role`, `isSuperAdmin`, `status`, or `clickPermissions` on update (`affectedKeys().hasOnly(['displayName', 'phone', 'aiToolAccounts', 'lastLoginAt', 'updatedAt'])`).
5. A non-admin user can ONLY create `/accessRequests/{requestId}` with `ownerUid == request.auth.uid`, `status == 'pending'`, `desiredRole != 'Administrator'`, and non-restricted `permissionKey`.
6. Users can only list/read their own `/accessRequests` (`resource.data.ownerUid == request.auth.uid`); only Super-Admin can list all requests and update `status`.
7. Audit logs are append-only by the authenticated author (`ownerUid == request.auth.uid`) and readable solely by Super-Admin.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/{uid}` -> DENIED.
2. Unverified email user creating `/users/{uid}` -> DENIED.
3. Staff user creating `/users/{uid}` with `isSuperAdmin: true` -> DENIED.
4. Staff user creating `/users/{uid}` with `role: 'Administrator'` -> DENIED.
5. Staff user creating `/users/{uid}` with `clickPermissions.action_delete_project: true` -> DENIED.
6. Staff user updating `/users/{uid}` with `clickPermissions.tab_settings: true` -> DENIED.
7. Staff user updating `/users/{uid}` with shadow key `isAdminOverride: true` -> DENIED.
8. Staff user reading another user's `/users/{otherUid}` (PII leak) -> DENIED.
9. Staff user creating `/accessRequests/{id}` with `ownerUid != request.auth.uid` -> DENIED.
10. Staff user creating `/accessRequests/{id}` with `status: 'approved'` or `desiredRole: 'Administrator'` -> DENIED.
11. Staff user updating `/accessRequests/{id}` to self-approve `status: 'approved'` -> DENIED.
12. Staff user listing `/auditLogs` or `/users` -> DENIED.
