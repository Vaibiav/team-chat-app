const express = require('express');
const { createGroup, getMyGroups } = require('../controllers/groupController');
const {
  sendMessage,
  getGroupMessages,
  getPrivateMessages,
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// All chat routes require authentication
router.use(protect);

// Group routes
router.post('/groups', createGroup);
router.get('/groups', getMyGroups);

// Message routes
router.post('/messages', sendMessage);
router.get('/messages/group/:groupId', getGroupMessages);
router.get('/messages/private/:userId', getPrivateMessages);

module.exports = router;
