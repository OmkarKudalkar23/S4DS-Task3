const express = require('express');
const router = express.Router();
const TaskController = require('../controllers/taskController');
const { authMiddleware } = require('../middleware/authMiddleware');

router.get('/tasks', authMiddleware, TaskController.getAllTasks);
router.get('/tasks/:id', authMiddleware, TaskController.getTask);
router.post('/tasks', authMiddleware, TaskController.createTask);
router.put('/tasks/:id', authMiddleware, TaskController.updateTask);
router.delete('/tasks/:id', authMiddleware, TaskController.deleteTask);

module.exports = router;
