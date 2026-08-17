const TaskModel = require('../models/taskModel');

const TaskService = {
  getAllTasks(ownerId) {
    return TaskModel.findByOwner(ownerId);
  },

  getTaskById(id, ownerId) {
    const task = TaskModel.findById(id);

    if (!task || task.ownerId !== ownerId) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    return task;
  },

  createTask({ ownerId, title }) {
    return TaskModel.create({ ownerId, title });
  },

  updateTask(id, ownerId, fields) {
    const existing = TaskModel.findById(id);

    if (!existing || existing.ownerId !== ownerId) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    return TaskModel.update(id, fields);
  },

  deleteTask(id, ownerId) {
    const existing = TaskModel.findById(id);

    if (!existing || existing.ownerId !== ownerId) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    return TaskModel.delete(id);
  }
};

module.exports = TaskService;