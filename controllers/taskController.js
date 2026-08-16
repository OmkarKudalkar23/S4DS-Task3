const TaskService = require('../services/taskService');
const { validateTaskInput } = require('../utils/validators');

// FIX (V7/V8): a task is accessible only to its owner, or to an admin.
function canAccess(task, user) {
  return task.ownerId === user.id || user.role === 'admin';
}

const TaskController = {
  async getAllTasks(req, res) {
    try {
      const all = TaskService.getAllTasks();
      // FIX (V8): normal users only ever see their own tasks; admins see everything.
      const tasks = req.user.role === 'admin'
        ? all
        : all.filter(t => t.ownerId === req.user.id);
      res.json({ tasks });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async getTask(req, res) {
    try {
      const task = TaskService.getTaskById(req.params.id);
      // FIX (V7): return 404 (not 403) for tasks you do not own, so existence is not leaked.
      if (!canAccess(task, req.user)) {
        return res.status(404).json({ error: 'Task not found' });
      }
      res.json({ task });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async createTask(req, res) {
    try {
      const errors = validateTaskInput(req.body);
      if (errors.length > 0) {
        return res.status(400).json({ errors });
      }

      const task = TaskService.createTask({
        ownerId: req.user.id,
        title: req.body.title
      });

      res.status(201).json({ message: 'Task created', task });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async updateTask(req, res) {
    try {
      const existing = TaskService.getTaskById(req.params.id);
      if (!canAccess(existing, req.user)) {
        return res.status(404).json({ error: 'Task not found' });
      }

      const { title, completed } = req.body;
      const fields = {};

      if (title !== undefined) {
        if (!title || typeof title !== 'string' || title.trim().length === 0) {
          return res.status(400).json({ error: 'Title cannot be empty' });
        }
        fields.title = title;
      }

      if (completed !== undefined) {
        fields.completed = Boolean(completed);
      }

      const task = TaskService.updateTask(req.params.id, fields);
      res.json({ message: 'Task updated', task });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async deleteTask(req, res) {
    try {
      const existing = TaskService.getTaskById(req.params.id);
      if (!canAccess(existing, req.user)) {
        return res.status(404).json({ error: 'Task not found' });
      }
      TaskService.deleteTask(req.params.id);
      res.json({ message: 'Task deleted' });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = TaskController;
