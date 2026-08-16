# TaskMaster Security Assessment Report

## Overview
This document details the security audit performed on the TaskMaster REST API codebase. A total of 8 security vulnerabilities were identified, exploited, remediated with production-grade security fixes, and verified.

---

## Identified & Remediated Vulnerabilities

### 1. Privilege Escalation via User-Controlled Role Assignment
- **Location:** `controllers/authController.js`, `services/authService.js`, `models/userModel.js`
- **Severity:** High
- **Exploit:** The registration endpoint (`POST /api/auth/register`) accepted a user-supplied `role` parameter in the request body (e.g., `{"role": "admin"}`), allowing unprivileged self-registration of administrator accounts.
- **Impact:** Unauthorized users could gain administrative privileges across the system.
- **Fix:** Stripped `role` from request body in `authController.js` and hardcoded default role assignment to `'user'` on registration.
- **Verification:** Sent registration requests containing `"role": "admin"`; verified created user object returned `"role": "user"`.

---

### 2. Broken Object Level Authorization (IDOR) on User Profile Update
- **Location:** `routes/userRoutes.js`, `controllers/userController.js`
- **Severity:** High
- **Exploit:** `PUT /api/me` allowed updating user profiles without validating that the authenticated user matches the target profile being modified.
- **Impact:** Attackers could tamper with other users' profile details.
- **Fix:** Enforced `authMiddleware` on `PUT /api/me` and restricted profile updates strictly to the authenticated user's ID (`req.user.id`).
- **Verification:** Verified `PUT /api/me` requires a valid Bearer token and only modifies the authenticated user's own profile.

---

### 3. Missing Access Control / Authorization Bypass on Admin Endpoints
- **Location:** `routes/adminRoutes.js`
- **Severity:** High
- **Exploit:** The user deletion endpoint (`DELETE /api/admin/users/:id`) lacked `adminMiddleware`, allowing any authenticated standard user to delete arbitrary accounts.
- **Impact:** Unauthorized account deletion and Denial of Service.
- **Fix:** Added `adminMiddleware` to the `DELETE /api/admin/users/:id` route definition in `adminRoutes.js`.
- **Verification:** Attempted calling `DELETE /api/admin/users/:id` with a normal user JWT; request was rejected with `403 Forbidden`. Admin JWT successfully deleted accounts.

---

### 4. Sensitive Data Exposure (Password Hash Disclosure)
- **Location:** `controllers/userController.js`, `services/authService.js`
- **Severity:** Medium
- **Exploit:** The `GET /api/me` endpoint returned the entire user object including the bcrypt password hash.
- **Impact:** Exposure of password hashes enables offline brute-force and dictionary attacks.
- **Fix:** Sanitized user object in `userController.js` and `authService.js` to strip `password` (and `passwordHash`) before sending HTTP response JSON.
- **Verification:** Called `GET /api/me` with valid credentials; verified response payload contains no password or hash fields.

---

### 5. Insecure Direct Object Reference (IDOR) & Missing Task Ownership Control
- **Location:** `controllers/taskController.js`, `routes/taskRoutes.js`
- **Severity:** High
- **Exploit:** Task endpoints (`GET /api/tasks`, `GET /api/tasks/:id`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`) either lacked authentication or failed to verify that the task belonged to `req.user.id`.
- **Impact:** Users could view, modify, or delete tasks belonging to other users.
- **Fix:** Added `authMiddleware` to all task routes. Enforced ownership checks in `taskController.js` so standard users can only access/manage their own tasks (`task.ownerId === req.user.id`), while administrators retain full management access.
- **Verification:** User A attempted to access and delete User B's task; API returned `403 Forbidden`. User A listing tasks returned only User A's tasks. Admin listing tasks returned all tasks.

---

### 6. Hardcoded Secret Key in JWT Verification Logic
- **Location:** `utils/jwt.js`
- **Severity:** High
- **Exploit:** JWT signing and verification relied on a static fallback string (`"supersecretkey123"`) when `process.env.JWT_SECRET` was undefined.
- **Impact:** Attackers could forge valid JWT tokens using the known default secret key.
- **Fix:** Removed hardcoded secret fallback; application now requires `process.env.JWT_SECRET` and throws an explicit initialization error if missing.
- **Verification:** Started server without `JWT_SECRET` set and verified immediate server exit with error; set `JWT_SECRET` environment variable and verified normal startup and token signing/verification.

---

### 7. Sensitive Information Leakage via Unhandled Stack Traces
- **Location:** `middleware/errorHandler.js`
- **Severity:** Low / Informational
- **Exploit:** Centralized error handling middleware returned full exception stack traces (`err.stack`) in JSON responses when runtime errors occurred.
- **Impact:** Leaks internal paths, module versions, and implementation details to potential attackers.
- **Fix:** Sanitized error responses in `errorHandler.js` to return only safe error messages and standard status codes, while logging stack traces internally on the server.
- **Verification:** Triggered deliberate server errors; confirmed response JSON contains no stack trace details.

---

### 8. Weak Password Policy & Insufficient Input Validation
- **Location:** `utils/validators.js`
- **Severity:** Medium
- **Exploit:** Password validation allowed very short passwords (fewer than 6 characters).
- **Impact:** Vulnerable to brute-force credential stuffing and password guessing attacks.
- **Fix:** Enforced minimum password length of 8 characters in `utils/validators.js`.
- **Verification:** Attempted registration with 5-character password (`400 Bad Request`); attempted registration with 8+ character password (accepted).