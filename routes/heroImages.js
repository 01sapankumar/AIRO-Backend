const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { protect, authorize } = require('../middleware/auth');
const {
  getActiveHeroImages,
  getAllHeroImages,
  createHeroImage,
  updateHeroImage,
  deleteHeroImage,
} = require('../controllers/heroImagesController');

const router = express.Router();

// Storage for hero uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../public/uploads/hero');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'hero-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) return cb(null, true);
    cb('Error: Images only (jpeg, jpg, png, gif, webp)!');
  },
});

// Public list
router.get('/', getActiveHeroImages);

// Admin-only management
router.use(protect);
router.use(authorize('admin'));

router.get('/all', getAllHeroImages);
router.post('/', upload.single('image'), createHeroImage);
router.put('/:id', updateHeroImage);
router.delete('/:id', deleteHeroImage);

module.exports = router;
