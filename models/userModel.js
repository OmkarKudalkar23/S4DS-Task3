const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const FILE_PATH = path.join(DATA_DIR, 'users.json');

function readUsers() {
  if (!fs.existsSync(FILE_PATH)) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(FILE_PATH, '[]', 'utf-8');
    return [];
  }
  const raw = fs.readFileSync(FILE_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeUsers(users) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(FILE_PATH, JSON.stringify(users, null, 2), 'utf-8');
}

const UserModel = {
  findAll() {
    return readUsers();
  },

  findById(id) {
    const users = readUsers();
    return users.find(u => u.id === id) || null;
  },

  findByUsername(username) {
    const users = readUsers();
    return users.find(u => u.username === username) || null;
  },

  create({ username, passwordHash, role }) {
    const users = readUsers();
    const id = String(Date.now());
    const user = { id, username, password_hash: passwordHash, role: role || 'user' };
    users.push(user);
    writeUsers(users);
    return user;
  },

  update(id, fields) {
    const users = readUsers();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return null;

    Object.keys(fields).forEach(key => {
      users[index][key] = fields[key];
    });

    writeUsers(users);
    return users[index];
  },

  delete(id) {
    const users = readUsers();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return false;

    // Prevent deleting the last admin
    const admins = users.filter(u => u.role === 'admin');
    if (users[index].role === 'admin' && admins.length <= 1) {
      return false;
    }

    users.splice(index, 1);
    writeUsers(users);
    return true;
  }
};

module.exports = UserModel;
