# WORD SWITCH Security Specification

## 1. Data Invariants
1. Private account details (`email`, `blockedIds`, preferences) live exclusively under `/users/{userId}` and are unreadable by other players.
2. Public profiles under `/publicProfiles/{userId}` never store PII (`email`, phone numbers, addresses).
3. Subcollections under `/users/{userId}/*` require exact ownership (`request.auth.uid == userId`) and matching `uid` field.
4. All document IDs must match `^[a-zA-Z0-9_\-]+$` and stay within 128 characters.
5. All string fields enforce explicit `minLength`/`maxLength` bounds and arrays enforce `.size() <= MAX`.
6. Timestamp fields (`createdAt`, `updatedAt`, `joinedAt`) must equal server `request.time`.
7. Completed tournaments (`status == 'completed'`) and resolved reports (`status == 'resolved'`) are terminal and locked against non-admin mutations.
8. Admin-managed vocabulary (`/customWords`) and moderation reads (`/reports`) require a verified admin (`request.auth.token.email == 'projectict81@gmail.com' && request.auth.token.email_verified == true` or `/admins/{uid}`).
9. Friend requests can only be created by `fromUid`, read by `fromUid` or `toUid`, and transitioned (`pending -> accepted/rejected`) only by `toUid`.
10. Daily leaderboard entries and tournament participants cannot impersonate another player's `uid`.

## 2. Dirty Dozen Adversarial Payloads
1. **Cross-user PII Read**: `GET /users/victim-uid` as `attacker-uid` -> DENIED.
2. **Shadow Field Injection**: `CREATE /publicProfiles/u1` with extra `isAdmin: true` -> DENIED.
3. **Unverified Admin Spoof**: `CREATE /customWords/w1` with `email: 'projectict81@gmail.com'` and `email_verified: false` -> DENIED.
4. **UID Impersonation**: `CREATE /users/u1/matches/m1` with `uid: 'victim-uid'` -> DENIED.
5. **Client Timestamp Forgery**: `CREATE /publicProfiles/u1` with client-chosen `updatedAt` != `request.time` -> DENIED.
6. **ID Poisoning**: `CREATE /publicProfiles/<1500-char-id>` -> DENIED.
7. **Unbounded Array Flood**: `UPDATE /users/u1` with `blockedIds` length 500 -> DENIED.
8. **Value Poisoning**: `UPDATE /publicProfiles/u1` setting `rating: "999999"` (string) -> DENIED.
9. **Friend Request Forgery**: `UPDATE /friendRequests/r1` as `fromUid` setting `status: 'accepted'` -> DENIED.
10. **Terminal Tournament Tampering**: `UPDATE /tournaments/t1` where existing `status == 'completed'` -> DENIED.
11. **Report Scraping**: `LIST /reports` as non-admin signed-in user -> DENIED.
12. **Blanket Unscoped List**: `LIST /friendRequests` without `fromUid`/`toUid` scoping -> DENIED.
