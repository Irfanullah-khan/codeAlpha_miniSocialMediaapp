const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

// @route   POST /api/posts
// @desc    Create a post
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { content, image } = req.body;

    if (!content) {
      return res.status(400).json({ message: 'Content is required' });
    }

    const post = await Post.create({
      userId: req.user.id,
      content,
      image,
    });

    res.status(201).json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/posts
// @desc    Get all posts (News feed based on following or all posts)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('userId', 'username profileImage')
      .sort({ createdAt: -1 });
    
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/posts/:id
// @desc    Get post by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('userId', 'username profileImage');

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.json(post);
  } catch (err) {
    console.error(err);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Post not found' });
    }
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/posts/:id
// @desc    Update a post
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is the post owner
    if (post.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to edit this post' });
    }

    const { content, image } = req.body;

    const postFields = {};
    if (content) postFields.content = content;
    if (image !== undefined) postFields.image = image;

    const updatedPost = await Post.findByIdAndUpdate(
      req.params.id,
      { $set: postFields },
      { new: true }
    );

    res.json(updatedPost);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/posts/:id
// @desc    Delete a post
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user is the post owner
    if (post.userId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to delete this post' });
    }

    await post.deleteOne();

    res.json({ message: 'Post removed' });
  } catch (err) {
    console.error(err);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Post not found' });
    }
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/posts/like/:id
// @desc    Like or unlike a post
// @access  Private
router.put('/like/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if the post has already been liked
    if (post.likes.includes(req.user.id)) {
      // Unlike post
      post.likes = post.likes.filter(id => id.toString() !== req.user.id);
      await post.save();
      return res.json({ message: 'Post unliked', likes: post.likes });
    }

    // Like post
    post.likes.push(req.user.id);
    await post.save();
    
    // Create Notification
    if (post.userId.toString() !== req.user.id) {
      const Notification = require('../models/Notification');
      await Notification.create({
        recipientId: post.userId,
        senderId: req.user.id,
        type: 'like',
        postId: post.id
      });
    }

    res.json({ message: 'Post liked', likes: post.likes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
