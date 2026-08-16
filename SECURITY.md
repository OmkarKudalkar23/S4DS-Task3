# Security Audit & Vulnerability Report (TaskMaster API)

This document provides a detailed security vulnerability assessment, exploit demonstrations, impact analyses, technical remediations, and verification evidence for the **TaskMaster API** as part of **Task 3: Security Breach**.

---

## Vulnerability Summary Matrix

| # | Vulnerability Name | Affected Component & Line | Vulnerability Type | Severity |
|---|---|---|---|---|
| 1 | **Unauthenticated Task Deletion** | [`routes/taskRoutes.js:10`](routes/taskRoutes.js) | Authentication Bypass / Broken Access Control | **Critical** |
| 2 | **Broken Object-Level Authorization (BOLA/IDOR) on Tasks** | [`controllers/taskController.js:5-62`](controllers/taskController.js), [`services/taskService.js:4-43`](services/taskService.js) | Broken Object Level Authorization (OWASP API1) | **High** |
| 3 | **Privilege Escalation via Mass Assignment on Registration** | [`controllers/authController.js:12`](controllers/authController.js), [`services/authService.js:17`](services/authService.js) | Mass Assignment / Privilege Escalation | **Critical** |
| 4 | **Unauthenticated Account Takeover & ID Manipulation via Profile Update** | [`routes/userRoutes.js:7`](routes/userRoutes.js), [`controllers/userController.js:20`](controllers/userController.js) | Authentication Bypass / Broken Access Control | **Critical** |
| 5 | **Vertical Privilege Escalation via Profile Update** | [`controllers/userController.js:42-44`](controllers/userController.js) | Broken Authorization / Privilege Escalation | **High** |
| 6 | **Broken Function-Level Authorization on User Deletion** | [`routes/adminRoutes.js:7`](routes/adminRoutes.js) | Broken Function Level Authorization (OWASP API5) | **High** |
| 7 | **Sensitive Data Exposure (Password Hash Leakage)** | [`controllers/userController.js:12,48`](controllers/userController.js), [`controllers/adminController.js:7`](controllers/adminController.js) | Sensitive Data Exposure / Cryptographic Failure | **High** |
| 8 | **Insecure Cryptographic Configuration & Hardcoded JWT Secret** | [`utils/jwt.js:3,6`](utils/jwt.js) | Insecure JWT / Secrets Management | **Medium** |
| 9 | **Information Disclosure via Error Stack Traces (Hardening)** | [`middleware/errorHandler.js:8`](middleware/errorHandler.js) | Improper Error Handling / Info Disclosure | **Low** |

---

## Detailed Vulnerability Reports

### 1. Unauthenticated Task Deletion
* **Name:** Unauthenticated Task Deletion (Authentication Bypass)
* **Location:** `routes/taskRoutes.js` (Line 10)
* **Exploit:**
  An unauthenticated attacker sends an HTTP `DELETE` request directly to `/api/tasks/:id` without supplying any `Authorization` header or credentials:
  ```bash
  curl -X DELETE http://localhost:3000/api/tasks/1786885056066
  ```
* **Impact:** Any anonymous visitor can delete any user's tasks across the platform simply by guessing, enumerating, or intercepting task IDs, causing catastrophic data loss and denial of service.
* **Fix:** Apply `authMiddleware` to the `DELETE /tasks/:id` route in `routes/taskRoutes.js` and enforce ownership validation in the service layer.
  ```javascript
  router.delete('/tasks/:id', authMiddleware, TaskController.deleteTask);
  ```
* **Verification:** Sending a `DELETE /api/tasks/:id` request without a valid Bearer token returns `401 Unauthorized` (`{ "error": "Access denied. No token provided." }`). Verified in automated test suite.

---

### 2. Broken Object-Level Authorization (BOLA / IDOR) on Tasks
* **Name:** Broken Object-Level Authorization on Task Endpoints (BOLA / IDOR)
* **Location:** `controllers/taskController.js` (Lines 5–62), `services/taskService.js` (Lines 4–43)
* **Exploit:**
  An authenticated standard user (e.g., User B) can:
  1. View all system tasks regardless of owner via `GET /api/tasks`.
  2. Read another user's task (e.g., User A's task `taskId`) via `GET /api/tasks/:id`.
  3. Modify another user's task via `PUT /api/tasks/:id`.
  4. Delete another user's task via `DELETE /api/tasks/:id`.
  ```bash
  # User B reading Alice's private task:
  curl -X GET http://localhost:3000/api/tasks/<alice_task_id> \
    -H "Authorization: Bearer <bob_jwt_token>"
  ```
* **Impact:** Total loss of tenant data isolation and privacy. Any regular user can access, alter, or purge tasks belonging to other users or administrators.
* **Fix:** 
  1. In `TaskService.getAllTasks(user)`: Return only tasks matching `task.ownerId === user.id` unless the user has the `admin` role.
  2. In `TaskService.getTaskById(id, user)`, `updateTask(id, fields, user)`, and `deleteTask(id, user)`: Check whether `task.ownerId === user.id` (or user is admin). If not, throw a `403 Forbidden` error.
* **Verification:** Requesting `GET`, `PUT`, or `DELETE` on a task owned by another user yields `403 Forbidden` (`{ "error": "Access denied to this task" }`). `GET /api/tasks` only returns tasks created by the caller.

---

### 3. Privilege Escalation via Mass Assignment on Registration
* **Name:** Privilege Escalation via Mass Assignment on `POST /api/register`
* **Location:** `controllers/authController.js` (Line 12), `services/authService.js` (Line 17)
* **Exploit:**
  When registering, an attacker includes `"role": "admin"` in the JSON request body:
  ```bash
  curl -X POST http://localhost:3000/api/register \
    -H "Content-Type: application/json" \
    -d '{"username": "attacker", "password": "password123", "role": "admin"}'
  ```
* **Impact:** Any user can instantly register arbitrary administrative accounts without prior authorization or verification, leading to complete platform compromise.
* **Fix:** Hardcode the default role to `'user'` in `services/authService.js` during self-registration and remove `role` parameter extraction from `controllers/authController.js`.
* **Verification:** Registering with `"role": "admin"` now strictly assigns `"role": "user"`. Verified in automated test suite.

---

### 4. Unauthenticated Account Takeover & ID Manipulation via Profile Update
* **Name:** Unauthenticated Arbitrary User Account Takeover (`PUT /api/me`)
* **Location:** `routes/userRoutes.js` (Line 7), `controllers/userController.js` (Line 20)
* **Exploit:**
  The `PUT /api/me` route lacked authentication middleware, and `UserController.updateProfile` evaluated `req.user ? req.user.id : req.body.id`. An unauthenticated attacker can supply any targeted user ID (such as admin ID `"1"`) in the request body to reset that user's password:
  ```bash
  curl -X PUT http://localhost:3000/api/me \
    -H "Content-Type: application/json" \
    -d '{"id": "1", "password": "hackedAdminPassword"}'
  ```
* **Impact:** Critical vulnerability allowing immediate takeover of any user or administrator account without needing any credentials or tokens.
* **Fix:**
  1. Add `authMiddleware` to `PUT /me` in `routes/userRoutes.js`.
  2. Rely strictly on `req.user.id` extracted from the verified JWT payload and completely ignore any `id` supplied in `req.body`.
* **Verification:** Unauthenticated requests to `PUT /api/me` return `401 Unauthorized`. Authenticated users cannot alter accounts other than their own authenticated ID.

---

### 5. Vertical Privilege Escalation via Profile Update
* **Name:** Vertical Privilege Escalation via `PUT /api/me`
* **Location:** `controllers/userController.js` (Lines 42–44)
* **Exploit:**
  An authenticated standard user sends a `PUT /api/me` request containing `"role": "admin"`:
  ```bash
  curl -X PUT http://localhost:3000/api/me \
    -H "Authorization: Bearer <user_jwt_token>" \
    -H "Content-Type: application/json" \
    -d '{"role": "admin"}'
  ```
* **Impact:** Standard users can self-elevate to administrative privileges at will.
* **Fix:** Prohibit the `role` field from being modified via `UserController.updateProfile`. Only non-privileged attributes (`username`, `password`) are accepted and validated.
* **Verification:** Passing `role` in `PUT /api/me` is ignored, and checking the user profile via `GET /api/me` confirms the role remains `'user'`.

---

### 6. Broken Function-Level Authorization on User Deletion
* **Name:** Missing Admin Authorization on `DELETE /api/admin/users/:id`
* **Location:** `routes/adminRoutes.js` (Line 7)
* **Exploit:**
  `routes/adminRoutes.js` attached `authMiddleware` to the delete user endpoint but omitted `adminMiddleware`. An ordinary logged-in user can delete any other account:
  ```bash
  curl -X DELETE http://localhost:3000/api/admin/users/1 \
    -H "Authorization: Bearer <regular_user_jwt_token>"
  ```
* **Impact:** Any authenticated standard user can delete administrator accounts or fellow user accounts, causing denial of service and data destruction.
* **Fix:** Add `adminMiddleware` to `DELETE /admin/users/:id` in `routes/adminRoutes.js`:
  ```javascript
  router.delete('/admin/users/:id', authMiddleware, adminMiddleware, AdminController.deleteUser);
  ```
* **Verification:** Invoking `DELETE /api/admin/users/:id` with a non-admin token returns `403 Forbidden` (`{ "error": "Admin access required." }`).

---

### 7. Sensitive Data Exposure (Password Hash Leakage)
* **Name:** Sensitive Data Exposure via User Model Responses
* **Location:** `controllers/userController.js` (Lines 12, 48), `controllers/adminController.js` (Line 7)
* **Exploit:**
  Endpoints `GET /api/me`, `PUT /api/me`, and `GET /api/admin/users` returned raw user database objects containing `password_hash`:
  ```bash
  curl -X GET http://localhost:3000/api/me -H "Authorization: Bearer <token>"
  # Response:
  # { "user": { "id": "1", "username": "admin", "password_hash": "$2a$10$...", "role": "admin" } }
  ```
* **Impact:** Exposure of bcrypt password hashes facilitates offline brute-force attacks and credential cracking against user and admin passwords.
* **Fix:** Enforce the use of `sanitizeUser()` and `sanitizeUsers()` from `utils/helpers.js` on all user responses across `userController.js` and `adminController.js`.
* **Verification:** Responses from `GET /api/me`, `PUT /api/me`, and `GET /api/admin/users` no longer include `password_hash`.

---

### 8. Insecure Cryptographic Configuration & Hardcoded JWT Secret
* **Name:** Hardcoded JWT Secret and Missing Token Expiration
* **Location:** `utils/jwt.js` (Lines 3, 6)
* **Exploit:**
  The JWT signing secret was hardcoded as a static plaintext string (`'taskmaster_secret_key_2024'`), and `jwt.sign()` was invoked without an `expiresIn` option.
  1. Anyone with access to the repo can craft arbitrary forged JWTs for any user ID and role without logging in.
  2. Captured tokens remain valid perpetually.
* **Fix:**
  1. Retrieve `JWT_SECRET` dynamically from `process.env.JWT_SECRET` (with dev fallback).
  2. Enforce token expiration (default `24h` or configurable via `process.env.JWT_EXPIRES_IN`).
* **Verification:** Decoded tokens now contain standard `exp` claims.

---

### 9. Additional Security Hardening: Stack Trace Exposure
* **Name:** Verbose Error Stack Trace Information Disclosure
* **Location:** `middleware/errorHandler.js` (Line 8)
* **Exploit:** Triggering unhandled errors returned raw server stack traces and absolute filesystem paths.
* **Fix:** Suppress `stack` in error responses unless `NODE_ENV === 'development'`.
* **Verification:** Error responses return clean, sanitized JSON messages in production mode.

---

## Security Verification & Test Suite

An automated end-to-end security verification test suite has been implemented at [`tests/security.test.js`](tests/security.test.js).

### Running Tests:
```bash
npm test
```

### Test Results:
```
====================================================
   TASKMASTER SECURITY AUDIT & VERIFICATION SUITE   
====================================================

--- 0. Setup Test Accounts ---
  [PASS] Admin login succeeded
  [PASS] User Alice registered
  [PASS] User Bob registered
  [PASS] Alice created a task

--- 1. Vulnerability: Unauthenticated Task Deletion ---
  [PASS] Unauthenticated DELETE /api/tasks/:id blocked (Status: 401)

--- 2. Vulnerability: BOLA/IDOR on Tasks ---
  [PASS] BOLA Read: Bob cannot read Alice's task (Status: 403)
  [PASS] BOLA Edit: Bob cannot edit Alice's task (Status: 403)
  [PASS] BOLA Delete: Bob cannot delete Alice's task (Status: 403)
  [PASS] Tenant Isolation: Bob's task list does not expose Alice's tasks

--- 3. Vulnerability: Privilege Escalation via Registration ---
  [PASS] Registration Mass Assignment blocked: Assigned role is 'user' (Expected: 'user')

--- 4. Vulnerability: Unauthenticated Profile Update & Account Takeover ---
  [PASS] Unauthenticated PUT /api/me blocked (Status: 401)

--- 5. Vulnerability: Vertical Privilege Escalation via Profile Update ---
  [PASS] Role tampering blocked: User role remains 'user'

--- 6. Vulnerability: Missing Admin Auth on User Deletion ---
  [PASS] Non-admin DELETE /api/admin/users/:id blocked with 403 (Status: 403)

--- 7. Vulnerability: Sensitive Data Exposure (Password Hash Leakage) ---
  [PASS] GET /api/me does not expose password_hash
  [PASS] PUT /api/me response does not expose password_hash
  [PASS] GET /api/admin/users does not expose password_hash for any user

--- 8. Vulnerability: JWT Secret & Expiration Configuration ---
  [PASS] JWT has expiration timestamp (exp: 1786971455)

====================================================
TEST SUMMARY: 17 PASSED, 0 FAILED
====================================================
```
