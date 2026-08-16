const TaskService = require('../services/taskService');
const { validateTaskInput } = require('../utils/validators');

const TaskController = {
  async getAllTasks(req, res) {
    try {
      const tasks = TaskService.getAllTasks(req.user);
      res.json({ tasks });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async getTask(req, res) {
    try {
      const task = TaskService.getTaskById(req.params.id, req.user);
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
        title: req.body.title.trim()
      });

      res.status(201).json({ message: 'Task created', task });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async updateTask(req, res) {
    try {
      const { title, completed } = req.body;
      const fields = {};

      if (title !== undefined) {
        if (!title || typeof title !== 'string' || title.trim().length === 0) {
          return res.status(400).json({ error: 'Title cannot be empty' });
        }
        fields.title = title.trim();
      }

      if (completed !== undefined) {
        fields.completed = Boolean(completed);
      }

      const task = TaskService.updateTask(req.params.id, fields, req.user);
      res.json({ message: 'Task updated', task });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  async deleteTask(req, res) {
    try {
      TaskService.deleteTask(req.params.id, req.user);
      res.json({ message: 'Task deleted' });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  }
};

module.exports = TaskController;
