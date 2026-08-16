require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const adminRoutes = require('./routes/adminRoutes');
const userRoutes = require('./routes/userRoutes');

const { errorHandler } = require('./middleware/errorHandler');
const { requestLogger } = require('./middleware/logger');

const app = express();

// HARDENING: secure HTTP response headers.
app.use(helmet());

// FIX/HARDENING: CORS is restricted to an explicit allow-list from the environment,
// instead of reflecting every origin. With no ALLOWED_ORIGINS set, cross-origin
// browser access is denied (server-to-server tools like curl are unaffected).
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);
app.use(cors({
  origin: allowedOrigins.length ? allowedOrigins : false,
  optionsSuccessStatus: 200
}));

app.use(express.json({ limit: '10kb' })); // HARDENING: cap body size

app.use(morgan('dev'));
app.use(requestLogger);

// HARDENING: throttle authentication endpoints to blunt brute-force / credential stuffing.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' }
});
app.use('/api/login', authLimiter);
app.use('/api/register', authLimiter);

app.use('/api', authRoutes);
app.use('/api', taskRoutes);
app.use('/api', adminRoutes);
app.use('/api', userRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'TaskMaster API is running' });
});

app.use(errorHandler);

module.exports = app;
