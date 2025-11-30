require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const { checkOverdueBooks, sendDueReminders } = require('./utils/cronJobs');

// Initialize express app
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/books', require('./routes/books'));
app.use('/api/borrow', require('./routes/borrow'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Library Management System API is running' });
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handler (must be last)
app.use(errorHandler);

// Start cron jobs
if (process.env.NODE_ENV !== 'test') {
  checkOverdueBooks();
  sendDueReminders();
}

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`📚 Library Management System`);
  console.log(`🌐 API: http://localhost:${PORT}/api`);
  console.log(`💻 Frontend: http://localhost:${PORT}`);
});

module.exports = app;
