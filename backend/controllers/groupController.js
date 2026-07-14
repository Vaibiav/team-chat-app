const Group = require('../models/Group');

// @desc   Create a new group. Creator becomes admin and is auto-added as a member.
// @route  POST /api/groups
const createGroup = async (req, res) => {
  try {
    const { name, members = [] } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' });
    }

    // Make sure the creator is included in the member list, without duplicates
    const uniqueMembers = Array.from(new Set([...members, req.user._id.toString()]));

    const group = await Group.create({
      name,
      admin: req.user._id,
      members: uniqueMembers,
    });

    const populatedGroup = await group.populate('members', 'name email isOnline');
    res.status(201).json(populatedGroup);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc   Get all groups the logged-in user belongs to
// @route  GET /api/groups
const getMyGroups = async (req, res) => {
  try {
    const groups = await Group.find({ members: req.user._id })
      .populate('members', 'name email isOnline')
      .populate('admin', 'name email')
      .sort({ updatedAt: -1 });

    res.status(200).json(groups);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createGroup, getMyGroups };
