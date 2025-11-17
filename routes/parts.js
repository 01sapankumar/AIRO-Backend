const express = require('express');
const { check } = require('express-validator');
const {
  getParts,
  getPart,
  createPart,
  updatePart,
  deletePart
} = require('../controllers/partController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.get('/', getParts);
router.get('/:id', getPart);

// Protected routes (require authentication and admin role)
router.use(protect, authorize('admin'));

router.post(
  '/',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('partNumber', 'Part number is required').not().isEmpty(),
    check('description', 'Description is required').not().isEmpty(),
    check('condition', 'Condition is required').not().isEmpty(),
    check('price', 'Price is required').isNumeric(),
    check('quantity', 'Quantity is required').isNumeric()
  ],
  createPart
);

router
  .route('/:id')
  .put(
    [
      check('name', 'Name is required').not().isEmpty(),
      check('partNumber', 'Part number is required').not().isEmpty(),
      check('description', 'Description is required').not().isEmpty(),
      check('condition', 'Condition is required').not().isEmpty(),
      check('price', 'Price is required').isNumeric(),
      check('quantity', 'Quantity is required').isNumeric()
    ],
    updatePart
  )
  .delete(deletePart);

module.exports = router;
