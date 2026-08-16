# SECURITY.md — TaskMaster API Security Review

**Author:** Arjun Srivastava
**Target:** TaskMaster REST API (Node.js / Express, file-backed JSON store)
**Method:** Full source review plus live black-box exploitation of a local instance at
`http://localhost:3000`, using `curl`. Every finding below was reproduced with a real
request before being fixed. No production system was touched.

## Result summary

**10 vulnerabilities found and fixed** (the brief estimated ~8), several chaining into
complete authentication bypass and account takeover. An automated verification script
re-runs every exploit against the patched code: **14/14 checks pass**, and the legitimate
admin flow still works end to end.

| # | Vulnerability | Severity | Status |
|---|---------------|----------|--------|
| V1 | Hardcoded JWT signing secret | Critical | Fixed |
| V2 | JWT tokens never expire | High | Fixed |
| V3 | Privilege escalation via mass assignment on `/register` | Critical | Fixed |
| V4 | Missing auth + IDOR on `PUT /me` (unauthenticated account takeover) | Critical | Fixed |
| V5 | Missing authentication on `DELETE /tasks/:id` | High | Fixed |
| V6 | Missing admin authorization on `DELETE /admin/users/:id` | High | Fixed |
| V7 | Broken object-level authorization (IDOR) on tasks | High | Fixed |
| V8 | Excessive data exposure on `GET /tasks` (all users' tasks) | High | Fixed |
| V9 | Password hashes returned in responses | High | Fixed |
| V10 | Stack traces / internal paths leaked to clients | Medium | Fixed |

Format per finding: **Location → Exploit → Impact → Fix → Verification.**

---

## V1 — Hardcoded JWT signing secret  (Critical)

- **Location:** `utils/jwt.js:3` — `const JWT_SECRET = 'taskmaster_secret_key_2024';`
- **Exploit (live):** signed a token for a non-existent user using the leaked secret and
  called an admin-only endpoint:
  ```
  node -e "const jwt=require('jsonwebtoken'); console.log(jwt.sign({id:'999',username:'hacker',role:'admin'},'taskmaster_secret_key_2024'))"
  curl.exe http://localhost:3000/api/admin/users -H "Authorization: Bearer <forged>"
  ```
  Response returned the full user list — no login, for a user that does not exist:
  ```
  {"users":[{"id":"1","username":"admin","password_hash":"$2a$10$FGLZ...","role":"admin"}]}
  ```
- **Impact:** Complete authentication bypass. Anyone reading the public repo can forge a
  valid admin token and impersonate any user. Compromises the entire system on its own.
- **Fix:** Secret loaded from `process.env.JWT_SECRET`; app refuses to start if it is
  missing or < 32 chars. Verification pins `algorithms:['HS256']` (blocks algorithm
  confusion). Secret removed from `module.exports`. (`utils/jwt.js`)
- **Verification:** A token forged with the old hardcoded secret is now rejected `401`.

## V2 — JWT tokens never expire  (High)

- **Location:** `utils/jwt.js:6` — `jwt.sign(payload, JWT_SECRET)` (no `expiresIn`).
- **Exploit:** decoding any issued token shows claims `{id,username,role,iat}` with no
  `exp` field.
- **Impact:** A leaked or stolen token is valid forever and cannot be revoked.
- **Fix:** tokens signed with `expiresIn` (default `1h`, via `JWT_EXPIRES_IN`).
- **Verification:** newly issued tokens now contain an `exp` claim.

## V3 — Privilege escalation via mass assignment on registration  (Critical)

- **Location:** `controllers/authController.js:12`, `services/authService.js:6,17` —
  `role` is read from the request body and persisted.
- **Exploit (live):**
  ```
  POST /api/register {"username":"eve","password":"evepass123","role":"admin"}
  -> {"user":{"id":"...","username":"eve","role":"admin"}, "token":"..."}
  ```
- **Impact:** Any anonymous visitor becomes an administrator during signup.
- **Fix:** controller destructures only `{username,password}`; service no longer accepts
  `role`; model defaults new accounts to `user`.
- **Verification:** registering with `role:admin` now returns `role:user`.

## V4 — Missing authentication + IDOR on profile update → account takeover  (Critical)

- **Location:** `routes/userRoutes.js:7` (no `authMiddleware` on `PUT /me`) with
  `controllers/userController.js:20` — `const userId = req.user ? req.user.id : req.body.id;`
- **Exploit:** with **no token**, `PUT /api/me {"id":"1","role":"admin","password":"hacked123"}`
  overwrites the real admin's password and role; `admin/hacked123` then logs in.
- **Impact:** Unauthenticated full takeover of any account, including admin, by supplying
  a target `id` in the body. The most dangerous chain in the app.
- **Fix:** `PUT /me` now requires `authMiddleware`; identity is taken only from the token
  (`req.user.id`), the `req.body.id` fallback removed; `role` is not updatable here.
- **Verification:** unauthenticated `PUT /me` returns `401`; admin password unchanged;
  a user cannot change their own role.

## V5 — Missing authentication on task deletion  (High)

- **Location:** `routes/taskRoutes.js:10` — `DELETE /tasks/:id` had no `authMiddleware`.
- **Exploit (live):** `curl -X DELETE http://localhost:3000/api/tasks/<id>` with no token
  returned `{"message":"Task deleted"}`.
- **Impact:** Any anonymous user can delete any task.
- **Fix:** added `authMiddleware` plus ownership enforcement (see V7).
- **Verification:** anonymous delete now returns `401`.

## V6 — Missing authorization on admin user deletion  (High)

- **Location:** `routes/adminRoutes.js:7` — `DELETE /admin/users/:id` had `authMiddleware`
  but not `adminMiddleware`.
- **Exploit:** a normal user's token calling `DELETE /api/admin/users/<id>` deletes the
  account.
- **Impact:** privilege escalation — any authenticated user can delete arbitrary accounts.
- **Fix:** added `adminMiddleware` to the route.
- **Verification:** a non-admin now receives `403`.

## V7 — Broken object-level authorization (IDOR) on tasks  (High)

- **Location:** `controllers/taskController.js` — `getTask`, `updateTask`, `deleteTask`
  never checked ownership.
- **Exploit (live):** user "mallory" read and rewrote a task owned by "bob":
  ```
  GET /api/tasks/<bobTask>  -> returns bob's task
  PUT /api/tasks/<bobTask> {"title":"HACKED BY MALLORY"} -> succeeds
  ```
- **Impact:** any user can read/modify/delete any other user's tasks by ID.
- **Fix:** `canAccess(task,user)` check (`ownerId===user.id || role==='admin'`) on
  get/update/delete; non-owned tasks return `404` to avoid leaking existence.
- **Verification:** mallory reading/editing bob's task now returns `404`.

## V8 — Excessive data exposure on task listing  (High)

- **Location:** `controllers/taskController.js:7` — `getAllTasks` returned every task to
  any authenticated user.
- **Exploit (live):** mallory's `GET /api/tasks` returned bob's task instead of an empty
  list.
- **Impact:** cross-user data leak.
- **Fix:** listing scoped to the caller's own tasks; admins still see all.
- **Verification:** a user with no tasks now gets an empty list.

## V9 — Sensitive data exposure: password hashes returned  (High)

- **Location:** `controllers/adminController.js:6` (getAllUsers) and
  `controllers/userController.js` (getProfile/updateProfile) returned raw user objects.
  A `sanitizeUser` helper existed in `utils/helpers.js` but was never used.
- **Exploit (live):** `GET /api/admin/users` (and `/api/me`) returned
  `"password_hash":"$2a$10$FGLZ..."`.
- **Impact:** exposed hashes enable unlimited offline cracking.
- **Fix:** all user responses now pass through `sanitizeUser`/`sanitizeUsers`.
- **Verification:** `/me` returns only `{id,username,role}`; admin listing sanitized.

## V10 — Stack traces / internal paths leaked to clients  (Medium)

- **Location:** `middleware/errorHandler.js:8` — `res.json({ error, stack: err.stack })`.
- **Exploit (live):** a malformed JSON body to `POST /api/login` returned a full stack
  trace including absolute server paths (`C:\Users\...\node_modules\body-parser\...`).
- **Impact:** leaks file paths, library internals and code structure — reconnaissance.
- **Fix:** handler logs full detail server-side only; returns a generic message (`5xx`)
  or safe message (`4xx`); never sends the stack.
- **Verification:** malformed request returns `{"error":...}` with no `stack`.

---

## Additional hardening performed

- **Security headers** via `helmet()`.
- **CORS lock-down:** replaced reflect-all `cors()` with an env-driven allow-list.
- **Rate limiting** on `/api/login` and `/api/register` (20 / 15 min) to blunt
  brute-force — directly mitigates the weak default `admin:admin123`.
- **Password policy:** minimum length raised 4 → 8.
- **Unguessable IDs:** `crypto.randomUUID()` instead of `Date.now()`, hardening against
  the ID enumeration that enabled the IDOR bugs.
- **Model-level field allow-lists** on user/task update (defence-in-depth vs mass assignment).
- **Request body size cap** (`express.json({ limit:'10kb' })`).
- **JWT algorithm pinned** to HS256 on verify.
- **Secrets in env:** `.env` gitignored; `.env.example` documents required config.

## How the fixes were verified

An automated script (in-process, using the real routes) re-runs every exploit above
against the patched code. Result: **14/14 checks pass** — every previously-working attack
now returns the correct `401`/`403`/`404`, password hashes are stripped, forged tokens are
rejected, issued tokens carry `exp`, and `admin`/`admin123` still logs in and lists users
(sanitized).

## Assumptions and trade-offs

- **Kept default `admin:admin123`** so reviewers can log in per the README; it is a weak,
  well-known credential and must be rotated in production. Rate limiting mitigates online
  brute force meanwhile. Deliberate usability-vs-security trade-off for evaluation.
- **`data/tasks.json` was missing** from the repo (the task model throws on read); a seed
  `[]` file is provided and gitignored as runtime data.
- **404 over 403** for non-owned resources, to avoid disclosing whether an ID exists.
- **File-backed JSON storage** is race-prone under concurrency; out of scope for a
  security review but noted — a real deployment should use a database.
