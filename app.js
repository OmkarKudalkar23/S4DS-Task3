require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const adminRoutes = require('./routes/adminRoutes');
const userRoutes = require('./routes/userRoutes');

const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/logger');

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use(requestLogger);

app.use('/api', authRoutes);
app.use('/api', taskRoutes);
app.use('/api', adminRoutes);
app.use('/api', userRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'TaskMaster API is running' });
});

app.use(errorHandler);

module.exports = app;
