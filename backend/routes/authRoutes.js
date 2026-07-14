const express = require('express');
const { registerUser, loginUser, logoutUser, getAllUsers } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Public routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Private routes (require a valid JWT)
router.post('/logout', protect, logoutUser);
router.get('/users', protect, getAllUsers);

module.exports = router;
