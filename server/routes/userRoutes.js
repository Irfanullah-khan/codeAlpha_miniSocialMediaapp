const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

// @route   GET /api/users/search
// @desc    Search users by username
// @access  Public
router.get('/search', async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ message: 'Query parameter q is required' });
    }

    const users = await User.find({
      username: { $regex: query, $options: 'i' }
    }).select('-password');
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/users/:id
// @desc    Get user profile by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('followers', 'username profileImage')
      .populate('following', 'username profileImage');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (err) {
    console.error(err);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user profile (bio, image)
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    // Check if user is trying to update their own profile
    if (req.user.id !== req.params.id) {
      return res.status(401).json({ message: 'Not authorized to update this profile' });
    }

    const { bio, profileImage, username, email } = req.body;

    const userFields = {};
    if (bio) userFields.bio = bio;
    if (profileImage) userFields.profileImage = profileImage;
    if (username) userFields.username = username;
    if (email) userFields.email = email;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: userFields },
      { new: true }
    ).select('-password');

    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/users/follow/:id
// @desc    Follow a user
// @access  Private
router.put('/follow/:id', protect, async (req, res) => {
  try {
    const userToFollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!userToFollow) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (userToFollow.id === currentUser.id) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    // Check if already following
    if (userToFollow.followers.includes(currentUser.id)) {
      return res.status(400).json({ message: 'Already following this user' });
    }

    // Add to followers of target user
    userToFollow.followers.push(currentUser.id);
    await userToFollow.save();

    // Add to following list of current user
    currentUser.following.push(userToFollow.id);
    await currentUser.save();

    // Create Notification
    const Notification = require('../models/Notification');
    await Notification.create({
      recipientId: userToFollow.id,
      senderId: currentUser.id,
      type: 'follow'
    });

    res.json({ message: 'User followed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/users/unfollow/:id
// @desc    Unfollow a user
// @access  Private
router.put('/unfollow/:id', protect, async (req, res) => {
  try {
    const userToUnfollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!userToUnfollow) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (userToUnfollow.id === currentUser.id) {
      return res.status(400).json({ message: 'You cannot unfollow yourself' });
    }

    // Check if not following
    if (!userToUnfollow.followers.includes(currentUser.id)) {
      return res.status(400).json({ message: 'Not following this user' });
    }

    // Remove from followers of target user
    userToUnfollow.followers = userToUnfollow.followers.filter(
      id => id.toString() !== currentUser.id
    );
    await userToUnfollow.save();

    // Remove from following list of current user
    currentUser.following = currentUser.following.filter(
      id => id.toString() !== userToUnfollow.id
    );
    await currentUser.save();

    res.json({ message: 'User unfollowed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
