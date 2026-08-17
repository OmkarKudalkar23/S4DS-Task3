const TaskModel = require('../models/taskModel');

const TaskService = {
  getAllTasks(ownerId) {
    return TaskModel.findByOwner(ownerId);
  },

  // Get a task  authenticated user
  getTaskById(id, ownerId) {
    const task = TaskModel.findById(id);

    if (!task) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    if (task.ownerId !== ownerId) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      throw err;
    }

    return task;
  },

  createTask({ ownerId, title }) {
    return TaskModel.create({ ownerId, title });
  },

  // Update only if  authenticated user owns the task
  updateTask(id, ownerId, fields) {
    const existing = TaskModel.findById(id);

    if (!existing) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    if (existing.ownerId !== ownerId) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      throw err;
    }

    return TaskModel.update(id, fields);
  },

  // Delete only if the authenticated user owns the task
  deleteTask(id, ownerId) {
    const existing = TaskModel.findById(id);

    if (!existing) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    if (existing.ownerId !== ownerId) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      throw err;
    }

    return TaskModel.delete(id);
  }
};

module.exports = TaskService;