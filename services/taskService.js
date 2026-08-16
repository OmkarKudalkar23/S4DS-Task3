const TaskModel = require('../models/taskModel');

const TaskService = {
  getAllTasks(user) {
    if (user && user.role === 'admin') {
      return TaskModel.findAll();
    }
    return TaskModel.findByOwner(user.id);
  },

  getTaskById(id, user) {
    const task = TaskModel.findById(id);
    if (!task) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.role !== 'admin' && task.ownerId !== user.id) {
      const err = new Error('Access denied to this task');
      err.statusCode = 403;
      throw err;
    }

    return task;
  },

  createTask({ ownerId, title }) {
    return TaskModel.create({ ownerId, title });
  },

  updateTask(id, fields, user) {
    const existing = TaskModel.findById(id);
    if (!existing) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.role !== 'admin' && existing.ownerId !== user.id) {
      const err = new Error('Access denied to this task');
      err.statusCode = 403;
      throw err;
    }

    return TaskModel.update(id, fields);
  },

  deleteTask(id, user) {
    const existing = TaskModel.findById(id);
    if (!existing) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    if (user.role !== 'admin' && existing.ownerId !== user.id) {
      const err = new Error('Access denied to this task');
      err.statusCode = 403;
      throw err;
    }

    return TaskModel.delete(id);
  }
};

module.exports = TaskService;
