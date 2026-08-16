const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const FILE_PATH = path.join(DATA_DIR, 'tasks.json');

function readTasks() {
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

function writeTasks(tasks) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(FILE_PATH, JSON.stringify(tasks, null, 2), 'utf-8');
}

const TaskModel = {
  findAll() {
    return readTasks();
  },

  findById(id) {
    const tasks = readTasks();
    return tasks.find(t => t.id === id) || null;
  },

  findByOwner(ownerId) {
    const tasks = readTasks();
    return tasks.filter(t => t.ownerId === ownerId);
  },

  create({ ownerId, title }) {
    const tasks = readTasks();
    const id = String(Date.now());
    const task = { id, ownerId, title, completed: false };
    tasks.push(task);
    writeTasks(tasks);
    return task;
  },

  update(id, fields) {
    const tasks = readTasks();
    const index = tasks.findIndex(t => t.id === id);
    if (index === -1) return null;

    Object.keys(fields).forEach(key => {
      tasks[index][key] = fields[key];
    });

    writeTasks(tasks);
    return tasks[index];
  },

  delete(id) {
    const tasks = readTasks();
    const index = tasks.findIndex(t => t.id === id);
    if (index === -1) return false;

    tasks.splice(index, 1);
    writeTasks(tasks);
    return true;
  }
};

module.exports = TaskModel;
