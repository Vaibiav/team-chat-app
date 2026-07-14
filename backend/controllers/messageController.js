const Message = require('../models/Message');

// @desc   Send a message to either a group or a specific user (one-to-one).
//         Exactly one of "groupId" or "receiverId" must be provided.
// @route  POST /api/messages
const sendMessage = async (req, res) => {
  try {
    const { content, groupId, receiverId } = req.body;

    if (!content || (!groupId && !receiverId)) {
      return res.status(400).json({ message: 'Content and either groupId or receiverId are required' });
    }

    const message = await Message.create({
      sender: req.user._id,
      content,
      group: groupId || null,
      receiver: receiverId || null,
    });

    const populatedMessage = await message.populate('sender', 'name email');
    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc   Get full chat history for a group
// @route  GET /api/messages/group/:groupId
const getGroupMessages = async (req, res) => {
  try {
    const messages = await Message.find({ group: req.params.groupId })
      .populate('sender', 'name email')
      .sort({ createdAt: 1 }); // Oldest first, so the frontend can render top-to-bottom

    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc   Get full one-to-one chat history between the logged-in user and another user
// @route  GET /api/messages/private/:userId
const getPrivateMessages = async (req, res) => {
  try {
    const otherUserId = req.params.userId;

    // Messages where either user sent to the other
    const messages = await Message.find({
      group: null,
      $or: [
        { sender: req.user._id, receiver: otherUserId },
        { sender: otherUserId, receiver: req.user._id },
      ],
    })
      .populate('sender', 'name email')
      .sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { sendMessage, getGroupMessages, getPrivateMessages };
