const express = require('express');
const { check } = require('express-validator');
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Protect all routes with authentication and admin role
router.use(protect, authorize('admin'));

// User management routes
router.get('/users', getUsers);
router.get('/users/:id', getUser);

router.post(
  '/users',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    check('role', 'Please specify user role').isIn(['user', 'admin'])
  ],
  createUser
);

router.put(
  '/users/:id',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('role', 'Please specify user role').isIn(['user', 'admin'])
  ],
  updateUser
);

router.delete('/users/:id', deleteUser);

// Part management routes
const partController = require('../controllers/partController');
router.get('/parts', partController.getParts);
router.get('/parts/:id', partController.getPart);
router.post('/parts', partController.createPart);
router.put('/parts/:id', partController.updatePart);
router.delete('/parts/:id', partController.deletePart);

module.exports = router;
