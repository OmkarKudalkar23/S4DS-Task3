const TaskService = require('../services/taskService');
const { validateTaskInput } = require('../utils/validators');


const TaskController = {
  async getAllTasks(req, res) {
    try {
      // Admin can view all tasks; normal users see only theirs
      const tasks = req.user.role === 'admin' ? TaskService.getAllTasks() : TaskService.getTasksByOwner(req.user.id);
      res.json({ tasks });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async getTask(req, res) {
    try {
      const task = await TaskService.getTaskById(req.params.id);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      // Ownership / admin check
      if (req.user.role !== 'admin' && task.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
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
      const task = await TaskService.getTaskById(req.params.id);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      // Ownership / admin check
      if (req.user.role !== 'admin' && task.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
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

      const updated = TaskService.updateTask(req.params.id, fields);
      res.json({ message: 'Task updated', task: updated });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async deleteTask(req, res) {
    try {
      const task = await TaskService.getTaskById(req.params.id);
      if (!task) {
        return res.status(404).json({ error: 'Task not found' });
      }
      // Ownership / admin check
      if (req.user.role !== 'admin' && task.ownerId !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      TaskService.deleteTask(req.params.id);
      res.json({ message: 'Task deleted' });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = TaskController;

