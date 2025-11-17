const express = require('express');
const { check } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { protect, authorize } = require('../middleware/auth');
const {
  createInquiry,
  getInquiries,
  updateInquiryStatus,
  deleteInquiry,
  getInquiryStatus,
  getInquiry,
  getUserInquiries,
  refreshInquiryPrices
} = require('../controllers/inquiryController');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../public/uploads/inquiries');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'inquiry-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Images only (jpeg, jpg, png, gif)!');
    }
  }
}).array('images', 3); // Maximum 3 images per inquiry

// Public routes
router.post(
  '/',
  upload,
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('phone', 'Phone number is required').not().isEmpty(),
    check('partName', 'Part name is required').not().isEmpty(),
    check('message', 'Message is required').not().isEmpty(),
  ],
  createInquiry
);

// Public status check
router.get('/:id/status', getInquiryStatus);

// Protected routes (admin only)
router.use(protect);
router.use(authorize('admin'));

// Get all inquiries with filtering, sorting, and pagination
// Example: /api/inquiries?status=completed&sort=-createdAt&page=1&limit=10
router.route('/')
  .get(getInquiries);

// Get single inquiry by ID
router.route('/:id')
  .get(getInquiry)
  .delete(deleteInquiry);

// Get all inquiries for a specific user
router.route('/user/:userId')
  .get(getUserInquiries);

// Update inquiry status
router.route('/:id/status/update')
  .put(updateInquiryStatus);

// Refresh prices for an inquiry
router.route('/:id/refresh-prices')
  .post(refreshInquiryPrices);

module.exports = router;
