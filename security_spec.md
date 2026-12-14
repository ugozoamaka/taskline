# Security Specification — Taskline

## 1. Data Invariants

1. **Identity Ownership**: Every `TaskList` and `Task` document belongs to a single verified Firebase user (`ownerId == request.auth.uid` and `request.auth.token.email_verified == true`).
2. **No Cross-User Leakage**: Users can only `get`, `list`, `create`, `update`, or `delete` documents where `ownerId == request.auth.uid`.
3. **Referential Integrity**: A `Task` may belong to `'inbox'` or to a `TaskList` document in `/lists/{listId}` that exists and is owned by the same user (`ownerId == request.auth.uid`).
4. **Immutable Provenance**: `ownerId` and `createdAt` can never change after document creation.
5. **Server-Enforced Timestamps**: `createdAt`, `updatedAt`, `completedAt` (when completed is `true`), and `reviewedAt` (when marking reviewed) must match `request.time`.
6. **Strict Schema & Bounds**: No extra shadow keys are permitted (`hasOnly`), and every string field enforces explicit min/max size bounds and regex patterns where applicable.
7. **Action-Scoped Updates**: Every update is constrained to a named action (`toggleComplete`, `editTask`, `reviewTask`) with `affectedKeys().hasOnly(...)` and `isValidTask(incoming())`.
8. **Uncompleted Deletion Integrity**: Tasks that are not yet completed (`existing().completed == false`) can be deleted by their owner; completed tasks cannot be deleted directly until reopened.

## 2. The "Dirty Dozen" Payloads

1. **Unauthenticated Create**: Unauthenticated user attempts to create `/tasks/task_1`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Signed-in user with `email_verified: false` attempts to create `/tasks/task_2`. Expected: `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A creates `/tasks/task_3` with `ownerId: "user_b"`. Expected: `PERMISSION_DENIED`.
4. **Cross-User Read (`get`)**: User B attempts `get` on `/tasks/task_owned_by_a`. Expected: `PERMISSION_DENIED`.
5. **Unscoped List Scrape**: User B runs an unscoped `list` query on `/tasks` without `where('ownerId', '==', 'user_b')`. Expected: `PERMISSION_DENIED`.
6. **Shadow Field Injection**: User A creates `/tasks/task_4` with an extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
7. **Orphaned / Foreign List Assignment**: User A creates `/tasks/task_5` with `listId: "list_owned_by_b"`. Expected: `PERMISSION_DENIED`.
8. **ID Poisoning (Resource Exhaustion)**: User A writes `/tasks/${"a".repeat(200)}` or `/tasks/bad$id`. Expected: `PERMISSION_DENIED`.
9. **String Overflow (Denial of Wallet)**: User A creates `/tasks/task_6` with `title` of 5,000 characters. Expected: `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: User A creates `/tasks/task_7` with `createdAt` backdated to 2020. Expected: `PERMISSION_DENIED`.
11. **Owner Reassignment on Update**: User A updates `/tasks/task_owned_by_a` to change `ownerId` to `"user_b"`. Expected: `PERMISSION_DENIED`.
12. **Delete Completed Task Bypass**: User A attempts to delete `/tasks/completed_task` directly without unticking (`completed == true`). Expected: `PERMISSION_DENIED`.
