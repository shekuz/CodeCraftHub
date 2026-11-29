const express = require('express');
const cors = require('cors');
const courseRoutes = require('./routes/courseRoutes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 4000;
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');

if (allowedOrigins.length > 0) {
  app.use('/api/courses', cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type']
  }));
}

app.use(express.json({ limit: '100kb' }));
app.use('/api/courses', courseRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`CodeCraftHub API listening on port ${PORT}`);
  });
}

module.exports = app;
