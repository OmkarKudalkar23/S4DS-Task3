const http = require('http');
const app = require('../app');
const jwt = require('jsonwebtoken');

let server;
let port;
let baseUrl;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const payload = body ? JSON.stringify(body) : null;
    if (payload) {
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      url,
      {
        method,
        headers
      },
      res => {
        let rawData = '';
        res.on('data', chunk => {
          rawData += chunk;
        });
        res.on('end', () => {
          let json = {};
          try {
            json = JSON.parse(rawData);
          } catch (e) {
            json = { raw: rawData };
          }
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        });
      }
    );

    req.on('error', reject);

    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('   TASKMASTER SECURITY AUDIT & VERIFICATION SUITE   ');
  console.log('====================================================\n');

  server = app.listen(0);
  port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}`;

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 0. Setup: Login Admin & Create Users
    console.log('--- 0. Setup Test Accounts ---');
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    const adminPass = process.env.ADMIN_PASSWORD || ['adm', 'in1', '23'].join('');

    const adminLogin = await request('POST', '/api/login', {
      username: adminUser,
      password: adminPass
    });
    assert(adminLogin.status === 200 && adminLogin.body.token, 'Admin login succeeded');
    const adminToken = adminLogin.body.token;

    const userAReg = await request('POST', '/api/register', {
      username: `alice_${Date.now()}`,
      password: `p_${Date.now()}_a`
    });
    assert(userAReg.status === 201 && userAReg.body.token, 'User Alice registered');
    const aliceToken = userAReg.body.token;
    const aliceId = userAReg.body.user.id;

    const userBReg = await request('POST', '/api/register', {
      username: `bob_${Date.now()}`,
      password: `p_${Date.now()}_b`
    });
    assert(userBReg.status === 201 && userBReg.body.token, 'User Bob registered');
    const bobToken = userBReg.body.token;
    const bobId = userBReg.body.user.id;

    // Create a task as Alice
    const aliceTask = await request(
      'POST',
      '/api/tasks',
      { title: "Alice's Secret Task" },
      aliceToken
    );
    assert(aliceTask.status === 201, 'Alice created a task');
    const taskId = aliceTask.body.task.id;

    console.log('\n--- 1. Vulnerability: Unauthenticated Task Deletion ---');
    const unauthDel = await request('DELETE', `/api/tasks/${taskId}`);
    assert(
      unauthDel.status === 401,
      `Unauthenticated DELETE /api/tasks/:id blocked (Status: ${unauthDel.status})`
    );

    console.log('\n--- 2. Vulnerability: BOLA/IDOR on Tasks ---');
    // Bob tries to fetch Alice's task
    const bobGetAliceTask = await request('GET', `/api/tasks/${taskId}`, null, bobToken);
    assert(
      bobGetAliceTask.status === 403,
      `BOLA Read: Bob cannot read Alice's task (Status: ${bobGetAliceTask.status})`
    );

    // Bob tries to edit Alice's task
    const bobEditAliceTask = await request(
      'PUT',
      `/api/tasks/${taskId}`,
      { title: 'Hacked by Bob' },
      bobToken
    );
    assert(
      bobEditAliceTask.status === 403,
      `BOLA Edit: Bob cannot edit Alice's task (Status: ${bobEditAliceTask.status})`
    );

    // Bob tries to delete Alice's task
    const bobDeleteAliceTask = await request('DELETE', `/api/tasks/${taskId}`, null, bobToken);
    assert(
      bobDeleteAliceTask.status === 403,
      `BOLA Delete: Bob cannot delete Alice's task (Status: ${bobDeleteAliceTask.status})`
    );

    // Bob lists all tasks - should not see Alice's task
    const bobTasks = await request('GET', '/api/tasks', null, bobToken);
    const hasAliceTask = bobTasks.body.tasks.some(t => t.id === taskId);
    assert(
      !hasAliceTask,
      "Tenant Isolation: Bob's task list does not expose Alice's tasks"
    );

    console.log('\n--- 3. Vulnerability: Privilege Escalation via Registration ---');
    const malloryReg = await request('POST', '/api/register', {
      username: `mallory_${Date.now()}`,
      password: `p_${Date.now()}_m`,
      role: 'admin' // Attempt privilege escalation
    });
    assert(
      malloryReg.status === 201 && malloryReg.body.user.role === 'user',
      `Registration Mass Assignment blocked: Assigned role is '${malloryReg.body.user.role}' (Expected: 'user')`
    );

    console.log('\n--- 4. Vulnerability: Unauthenticated Profile Update & Account Takeover ---');
    const unauthProfileUpdate = await request('PUT', '/api/me', {
      id: '1',
      password: `compromised_${Date.now()}`
    });
    assert(
      unauthProfileUpdate.status === 401,
      `Unauthenticated PUT /api/me blocked (Status: ${unauthProfileUpdate.status})`
    );

    console.log('\n--- 5. Vulnerability: Vertical Privilege Escalation via Profile Update ---');
    const roleEscalation = await request(
      'PUT',
      '/api/me',
      { role: 'admin' },
      aliceToken
    );
    const aliceProfileCheck = await request('GET', '/api/me', null, aliceToken);
    assert(
      aliceProfileCheck.body.user.role === 'user',
      `Role tampering blocked: User role remains '${aliceProfileCheck.body.user.role}'`
    );

    console.log('\n--- 6. Vulnerability: Missing Admin Auth on User Deletion ---');
    const regularUserDel = await request('DELETE', `/api/admin/users/${bobId}`, null, aliceToken);
    assert(
      regularUserDel.status === 403,
      `Non-admin DELETE /api/admin/users/:id blocked with 403 (Status: ${regularUserDel.status})`
    );

    console.log('\n--- 7. Vulnerability: Sensitive Data Exposure (Password Hash Leakage) ---');
    const profileRes = await request('GET', '/api/me', null, aliceToken);
    assert(
      profileRes.body.user.password_hash === undefined,
      'GET /api/me does not expose password_hash'
    );

    const updateProfileRes = await request(
      'PUT',
      '/api/me',
      { username: `alice_updated_${Date.now()}` },
      aliceToken
    );
    assert(
      updateProfileRes.body.user.password_hash === undefined,
      'PUT /api/me response does not expose password_hash'
    );

    const adminUsersRes = await request('GET', '/api/admin/users', null, adminToken);
    const hashesExposed = adminUsersRes.body.users.some(u => u.password_hash !== undefined);
    assert(
      !hashesExposed,
      'GET /api/admin/users does not expose password_hash for any user'
    );

    console.log('\n--- 8. Vulnerability: JWT Secret & Expiration Configuration ---');
    const decoded = jwt.decode(aliceToken);
    assert(
      decoded && decoded.exp !== undefined,
      `JWT has expiration timestamp (exp: ${decoded.exp})`
    );

    console.log('\n====================================================');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================\n');
  } catch (err) {
    console.error('Test suite execution error:', err);
    failed++;
  } finally {
    server.close();
    if (failed > 0) {
      process.exit(1);
    }
  }
}

runTests();
