const TaskModel = require('../models/taskModel');

const TaskService = {
  getAllTasks() {
    return TaskModel.findAll();
  },

  getTaskById(id) {
    const task = TaskModel.findById(id);
    if (!task) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }
    return task;
  },

  createTask({ ownerId, title }) {
    return TaskModel.create({ ownerId, title });
  },

  updateTask(id, fields) {
    const existing = TaskModel.findById(id);
    if (!existing) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    return TaskModel.update(id, fields);
  },

  deleteTask(id) {
    const existing = TaskModel.findById(id);
    if (!existing) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      throw err;
    }

    return TaskModel.delete(id);
  }
};

module.exports = TaskService;
