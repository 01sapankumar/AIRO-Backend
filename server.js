require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const cookieParser = require('cookie-parser');
const fileUpload = require('express-fileupload');

// Import routes
const authRoutes = require('./routes/auth');
const partRoutes = require('./routes/parts');
const adminRoutes = require('./routes/admin');
const inquiryRoutes = require('./routes/inquiries');
const heroImageRoutes = require('./routes/heroImages');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'public/uploads');
require('fs').mkdirSync(uploadsDir, { recursive: true });

const app = express();

// Middleware
app.use(cors({
  // Reflect request origin (safest for development; we use Bearer tokens, not cookies)
  origin: true,
  credentials: false,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200,
}));

// Explicitly handle preflight for all routes
app.options('*', cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(morgan('dev'));
app.use(cookieParser());

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(express.static('public'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/parts', partRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/hero-images', heroImageRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Something went wrong!' });
});
// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Airplane Autoparts API',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        register: 'POST /api/auth/register',
        me: 'GET /api/auth/me'
      },
      parts: {
        getAll: 'GET /api/parts',
        getOne: 'GET /api/parts/:id',
        create: 'POST /api/parts',
        update: 'PUT /api/parts/:id',
        delete: 'DELETE /api/parts/:id'
      },
      admin: {
        users: {
          getAll: 'GET /api/admin/users',
          getOne: 'GET /api/admin/users/:id',
          create: 'POST /api/admin/users',
          update: 'PUT /api/admin/users/:id',
          delete: 'DELETE /api/admin/users/:id'
        }
      }
    }
  });
});

// Connect to MongoDB
mongoose
  .connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log('Connected to MongoDB');
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
  });

module.exports = app;
