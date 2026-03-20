const Post         = require('../models/Post');
const User         = require('../models/User');
const xss          = require('xss');
const {
  Story, Reel, Conversation, Message,
  Notification, Ad, AdminScript, Report, ActivityLog
} = require('../models/models');

const extractTags = (text) => (text.match(/#[a-zA-Z0-9_]+/g) || []).map(t => t.slice(1).toLowerCase());

const notify = async (recipient, sender, type, extra = {}, io = null) => {
  if (!recipient || !sender) return;
  if (recipient.toString() === sender.toString()) return;
  try {
    const n = await Notification.create({ recipient, sender, type, ...extra });
    if (io) {
      const populated = await n.populate('sender', 'username avatar');
      io.to(recipient.toString()).emit('notification', populated);
    }
  } catch (e) {
    console.warn('Notify error:', e.message);
  }
};

// ─── POST ─────────────────────────────────────────────────────────────────────
exports.postCtrl = {
  async create(req, res, next) {
    try {
      const { caption = '', visibility = 'public', location = '' } = req.body;
      if (!req.files?.length) return res.status(400).json({ success: false, message: 'Upload at least one file' });
      const media = req.files.map(f => ({ url: f.path, publicId: f.filename, type: f.mimetype.startsWith('video') ? 'video' : 'image' }));
      const post = await Post.create({ author: req.user._id, media, caption: xss(caption), hashtags: extractTags(caption), visibility, location });
      await User.findByIdAndUpdate(req.user._id, { $inc: { postsCount: 1 } });
      const populated = await post.populate('author', 'username avatar isVerified');
      res.status(201).json({ success: true, post: populated });
    } catch (e) { next(e); }
  },

  async getFeed(req, res, next) {
    try {
      const { page = 1, limit = 10 } = req.query;
      const currentUser = await User.findById(req.user._id).select('following');
      const followingIds = currentUser.following || [];

      // Feed shows: own posts + following posts (public or followers-only)
      // If user follows nobody, also show recent public posts from everyone
      let posts;
      let total;

      if (followingIds.length > 0) {
        const ids = [...followingIds, req.user._id];
        posts = await Post.find({
          author: { $in: ids },
          isDeleted: false,
          visibility: { $in: ['public', 'followers'] }
        })
          .sort({ createdAt: -1 })
          .limit(+limit)
          .skip((+page - 1) * +limit)
          .populate('author', 'username avatar isVerified isOnline')
          .populate('comments.user', 'username avatar');
        total = await Post.countDocuments({ author: { $in: ids }, isDeleted: false });
      } else {
        // No following — show recent public posts from everyone
        posts = await Post.find({ isDeleted: false, visibility: 'public' })
          .sort({ createdAt: -1 })
          .limit(+limit)
          .skip((+page - 1) * +limit)
          .populate('author', 'username avatar isVerified isOnline')
          .populate('comments.user', 'username avatar');
        total = await Post.countDocuments({ isDeleted: false, visibility: 'public' });
      }

      res.json({ success: true, posts, hasMore: +page * +limit < total });
    } catch (e) { next(e); }
  },

  async explore(req, res, next) {
    try {
      const { page = 1, limit = 30, hashtag } = req.query;
      const f = { isDeleted: false, visibility: 'public' };
      if (hashtag) f.hashtags = hashtag.toLowerCase();
      const posts = await Post.find(f)
        .sort({ createdAt: -1 })
        .limit(+limit)
        .skip((+page - 1) * +limit)
        .populate('author', 'username avatar isVerified');
      // Sort by likes count in memory
      posts.sort((a, b) => (b.likes.length - a.likes.length) || (b.createdAt - a.createdAt));
      res.json({ success: true, posts });
    } catch (e) { next(e); }
  },

  async getOne(req, res, next) {
    try {
      const post = await Post.findById(req.params.id)
        .populate('author', 'username avatar isVerified isOnline')
        .populate('comments.user', 'username avatar isVerified')
        .populate('comments.replies.user', 'username avatar');
      if (!post || post.isDeleted) return res.status(404).json({ success: false, message: 'Post not found' });
      await Post.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
      res.json({ success: true, post });
    } catch (e) { next(e); }
  },

  async like(req, res, next) {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ success: false, message: 'Not found' });
      const liked = post.likes.includes(req.user._id);
      await Post.findByIdAndUpdate(req.params.id, liked ? { $pull: { likes: req.user._id } } : { $push: { likes: req.user._id } });
      if (!liked) await notify(post.author, req.user._id, 'like', { post: post._id }, req.io);
      res.json({ success: true, liked: !liked });
    } catch (e) { next(e); }
  },

  async comment(req, res, next) {
    try {
      const { text } = req.body;
      if (!text) return res.status(400).json({ success: false, message: 'Text required' });
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ success: false, message: 'Not found' });
      post.comments.push({ user: req.user._id, text: xss(text) });
      await post.save();
      await post.populate('comments.user', 'username avatar isVerified');
      await notify(post.author, req.user._id, 'comment', { post: post._id, message: text.slice(0, 50) }, req.io);
      res.status(201).json({ success: true, comment: post.comments[post.comments.length - 1] });
    } catch (e) { next(e); }
  },

  async deleteComment(req, res, next) {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ success: false, message: 'Not found' });
      const c = post.comments.id(req.params.commentId);
      if (!c) return res.status(404).json({ success: false, message: 'Comment not found' });
      const ok = c.user.toString() === req.user._id.toString()
        || post.author.toString() === req.user._id.toString()
        || ['admin','super_admin','moderator'].includes(req.user.role);
      if (!ok) return res.status(403).json({ success: false, message: 'Not authorized' });
      c.deleteOne(); await post.save();
      res.json({ success: true });
    } catch (e) { next(e); }
  },

  async save(req, res, next) {
    try {
      const u = await User.findById(req.user._id);
      const saved = u.savedPosts.includes(req.params.id);
      await User.findByIdAndUpdate(req.user._id, saved ? { $pull: { savedPosts: req.params.id } } : { $push: { savedPosts: req.params.id } });
      await Post.findByIdAndUpdate(req.params.id, saved ? { $pull: { savedBy: req.user._id } } : { $push: { savedBy: req.user._id } });
      res.json({ success: true, saved: !saved });
    } catch (e) { next(e); }
  },

  async update(req, res, next) {
    try {
      const post = await Post.findById(req.params.id);
      if (!post || post.author.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Not authorized' });
      const { caption, visibility, location } = req.body;
      if (caption !== undefined) { post.caption = xss(caption); post.hashtags = extractTags(post.caption); }
      if (visibility) post.visibility = visibility;
      if (location !== undefined) post.location = location;
      await post.save();
      res.json({ success: true, post });
    } catch (e) { next(e); }
  },

  async delete(req, res, next) {
    try {
      const post = await Post.findById(req.params.id);
      if (!post) return res.status(404).json({ success: false, message: 'Not found' });
      if (post.author.toString() !== req.user._id.toString() && !['admin','super_admin'].includes(req.user.role))
        return res.status(403).json({ success: false, message: 'Not authorized' });
      post.isDeleted = true; await post.save();
      await User.findByIdAndUpdate(post.author, { $inc: { postsCount: -1 } });
      res.json({ success: true });
    } catch (e) { next(e); }
  },

  async getSaved(req, res, next) {
    try {
      const u = await User.findById(req.user._id).populate({
        path: 'savedPosts',
        match: { isDeleted: false },
        populate: { path: 'author', select: 'username avatar isVerified' }
      });
      res.json({ success: true, posts: u.savedPosts });
    } catch (e) { next(e); }
  },
};

// ─── USER ─────────────────────────────────────────────────────────────────────
exports.userCtrl = {
  async getProfile(req, res, next) {
    try {
      const user = await User.findOne({ username: req.params.username })
        .select('-password -emailOTP -resetToken')
        .populate('followers', 'username avatar isVerified isOnline')
        .populate('following', 'username avatar isVerified isOnline');
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      if (req.user && user.blocked.includes(req.user._id)) return res.status(403).json({ success: false, message: 'Blocked' });
      const isFollowing = req.user ? user.followers.some(f => f._id.toString() === req.user._id.toString()) : false;
      const isOwn       = req.user ? user._id.toString() === req.user._id.toString() : false;
      // Check if the profile user is following back the current user
      const isFollowingBack = req.user ? user.following.some(f => f._id.toString() === req.user._id.toString()) : false;

      if (user.isPrivate && !isFollowing && !isOwn)
        return res.json({
          success: true,
          user: { _id: user._id, username: user.username, fullName: user.fullName, avatar: user.avatar, isPrivate: true, isVerified: user.isVerified, followersCount: user.followers.length, followingCount: user.following.length, postsCount: user.postsCount },
          isPrivate: true, isFollowing
        });
      res.json({ success: true, user, isFollowing, isOwn, isFollowingBack });
    } catch (e) { next(e); }
  },

  async getUserPosts(req, res, next) {
    try {
      const { page = 1, limit = 12 } = req.query;
      const user = await User.findOne({ username: req.params.username });
      if (!user) return res.status(404).json({ success: false, message: 'Not found' });
      const isOwn       = req.user?._id.toString() === user._id.toString();
      const isFollowing = req.user && user.followers.includes(req.user._id);
      const vis = isOwn ? {} : isFollowing ? { visibility: { $in: ['public','followers'] } } : { visibility: 'public' };
      const posts = await Post.find({ author: user._id, isDeleted: false, ...vis })
        .sort({ createdAt: -1 }).limit(+limit).skip((+page-1)*+limit)
        .populate('author', 'username avatar isVerified');
      const total = await Post.countDocuments({ author: user._id, isDeleted: false });
      res.json({ success: true, posts, total, pages: Math.ceil(total/+limit) });
    } catch (e) { next(e); }
  },

  async follow(req, res, next) {
    try {
      const target = await User.findById(req.params.id);
      if (!target) return res.status(404).json({ success: false, message: 'Not found' });
      if (target._id.toString() === req.user._id.toString()) return res.status(400).json({ success: false, message: "Can't follow yourself" });

      const isFollowing = target.followers.includes(req.user._id);
      if (isFollowing) {
        await User.findByIdAndUpdate(target._id, { $pull: { followers: req.user._id } });
        await User.findByIdAndUpdate(req.user._id, { $pull: { following: target._id } });
        return res.json({ success: true, isFollowing: false });
      }
      if (target.isPrivate) {
        if (!target.followRequests.includes(req.user._id)) {
          await User.findByIdAndUpdate(target._id, { $push: { followRequests: req.user._id } });
          await notify(target._id, req.user._id, 'follow_request', {}, req.io);
        }
        return res.json({ success: true, isPending: true });
      }
      await User.findByIdAndUpdate(target._id, { $push: { followers: req.user._id } });
      await User.findByIdAndUpdate(req.user._id, { $push: { following: target._id } });
      await notify(target._id, req.user._id, 'follow', {}, req.io);
      res.json({ success: true, isFollowing: true });
    } catch (e) { next(e); }
  },

  async acceptFollow(req, res, next) {
    try {
      const cur = await User.findById(req.user._id);
      if (!cur.followRequests.includes(req.params.id)) return res.status(400).json({ success: false, message: 'No such request' });
      await User.findByIdAndUpdate(req.user._id, { $pull: { followRequests: req.params.id }, $push: { followers: req.params.id } });
      await User.findByIdAndUpdate(req.params.id, { $push: { following: req.user._id } });
      res.json({ success: true });
    } catch (e) { next(e); }
  },

  async block(req, res, next) {
    try {
      const cur = await User.findById(req.user._id);
      const isBlocked = cur.blocked.includes(req.params.id);
      await User.findByIdAndUpdate(req.user._id, isBlocked
        ? { $pull: { blocked: req.params.id } }
        : { $push: { blocked: req.params.id }, $pull: { followers: req.params.id, following: req.params.id } });
      if (!isBlocked) await User.findByIdAndUpdate(req.params.id, { $pull: { followers: req.user._id, following: req.user._id } });
      res.json({ success: true, isBlocked: !isBlocked });
    } catch (e) { next(e); }
  },

  async updateProfile(req, res, next) {
    try {
      const { fullName, bio, website, isPrivate, theme } = req.body;
      const updates = {};
      if (fullName  !== undefined) updates.fullName  = fullName;
      if (bio       !== undefined) updates.bio       = xss(bio);
      if (website   !== undefined) updates.website   = website;
      if (isPrivate !== undefined) updates.isPrivate = isPrivate === 'true' || isPrivate === true;
      if (theme)                   updates.theme     = theme;
      if (req.files?.avatar?.[0])     updates.avatar     = req.files.avatar[0].path;
      if (req.files?.coverImage?.[0]) updates.coverImage = req.files.coverImage[0].path;
      const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).select('-password');
      res.json({ success: true, user });
    } catch (e) { next(e); }
  },

  async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = await User.findById(req.user._id).select('+password');
      if (!(await user.comparePassword(currentPassword))) return res.status(400).json({ success: false, message: 'Wrong current password' });
      user.password = newPassword; user.forcePasswordChange = false; await user.save();
      res.json({ success: true });
    } catch (e) { next(e); }
  },

  async search(req, res, next) {
    try {
      const { q, limit = 20 } = req.query;
      if (!q) return res.json({ success: true, users: [] });
      const users = await User.find({
        $or: [{ username: { $regex: q, $options: 'i' } }, { fullName: { $regex: q, $options: 'i' } }],
        isActive: true, isBanned: false
      }).select('username fullName avatar isVerified isOnline').limit(+limit);
      res.json({ success: true, users });
    } catch (e) { next(e); }
  },

  async suggestions(req, res, next) {
    try {
      const cur = await User.findById(req.user._id).select('following blocked');
      const exclude = [...cur.following, req.user._id, ...cur.blocked];
      const users = await User.find({ _id: { $nin: exclude }, isActive: true, isBanned: false })
        .select('username fullName avatar isVerified followers').limit(10);
      res.json({ success: true, users });
    } catch (e) { next(e); }
  },
};

// ─── STORY ────────────────────────────────────────────────────────────────────
exports.storyCtrl = {
  async create(req, res, next) {
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'Media required' });
      const story = await Story.create({
        author: req.user._id,
        media: { url: req.file.path, publicId: req.file.filename, type: req.file.mimetype.startsWith('video') ? 'video' : 'image' },
        caption: xss(req.body.caption || '')
      });
      res.status(201).json({ success: true, story: await story.populate('author', 'username avatar isVerified') });
    } catch (e) { next(e); }
  },
  async getFeed(req, res, next) {
    try {
      const { following } = await User.findById(req.user._id).select('following');
      const ids = [...following, req.user._id];
      const stories = await Story.find({ author: { $in: ids }, expiresAt: { $gt: new Date() } })
        .populate('author', 'username avatar isVerified isOnline').sort({ createdAt: -1 });
      const grouped = {};
      stories.forEach(s => {
        const uid = s.author._id.toString();
        if (!grouped[uid]) grouped[uid] = { user: s.author, stories: [] };
        grouped[uid].stories.push(s);
      });
      res.json({ success: true, storyGroups: Object.values(grouped) });
    } catch (e) { next(e); }
  },
  async view(req, res, next) {
    try {
      const story = await Story.findById(req.params.id);
      if (!story) return res.status(404).json({ success: false, message: 'Not found' });
      if (!story.viewers.some(v => v.user.toString() === req.user._id.toString())) {
        story.viewers.push({ user: req.user._id }); await story.save();
      }
      res.json({ success: true });
    } catch (e) { next(e); }
  },
  async delete(req, res, next) {
    try {
      const story = await Story.findById(req.params.id);
      if (!story || story.author.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Not authorized' });
      await story.deleteOne();
      res.json({ success: true });
    } catch (e) { next(e); }
  },
};

// ─── REEL ─────────────────────────────────────────────────────────────────────
exports.reelCtrl = {
  async create(req, res, next) {
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'Video required' });
      const { caption = '', audioName, audioArtist } = req.body;
      const videoUrl = `/api/videos/${req.file.filename}`;
      const reel = await Reel.create({
        author: req.user._id,
        video: { url: videoUrl, publicId: req.file.filename },
        caption: xss(caption),
        hashtags: extractTags(caption),
        audio: audioName ? { name: audioName, artist: audioArtist } : undefined
      });
      res.status(201).json({ success: true, reel: await reel.populate('author', 'username avatar isVerified') });
    } catch (e) { next(e); }
  },
  async getFeed(req, res, next) {
    try {
      const { page = 1, limit = 10 } = req.query;
      const reels = await Reel.find({ isDeleted: false })
        .sort({ trendingScore: -1, createdAt: -1 })
        .limit(+limit).skip((+page-1)*+limit)
        .populate('author', 'username avatar isVerified isOnline');
      res.json({ success: true, reels, hasMore: reels.length === +limit });
    } catch (e) { next(e); }
  },
  async like(req, res, next) {
    try {
      const reel = await Reel.findById(req.params.id);
      if (!reel) return res.status(404).json({ success: false, message: 'Not found' });
      const liked = reel.likes.includes(req.user._id);
      await Reel.findByIdAndUpdate(req.params.id, liked
        ? { $pull: { likes: req.user._id }, $inc: { trendingScore: -1 } }
        : { $push: { likes: req.user._id }, $inc: { trendingScore: 2 } });
      if (!liked) await notify(reel.author, req.user._id, 'reel_like', { reel: reel._id }, req.io);
      res.json({ success: true, liked: !liked });
    } catch (e) { next(e); }
  },
  async comment(req, res, next) {
    try {
      const reel = await Reel.findById(req.params.id);
      if (!reel) return res.status(404).json({ success: false, message: 'Not found' });
      reel.comments.push({ user: req.user._id, text: xss(req.body.text || '') });
      await reel.save();
      await Reel.findByIdAndUpdate(req.params.id, { $inc: { trendingScore: 1 } });
      res.status(201).json({ success: true, comment: reel.comments[reel.comments.length - 1] });
    } catch (e) { next(e); }
  },
  async view(req, res, next) {
    try { await Reel.findByIdAndUpdate(req.params.id, { $inc: { views: 1, trendingScore: 0.1 } }); res.json({ success: true }); }
    catch (e) { next(e); }
  },
  async delete(req, res, next) {
    try {
      const reel = await Reel.findById(req.params.id);
      if (!reel) return res.status(404).json({ success: false, message: 'Not found' });
      if (reel.author.toString() !== req.user._id.toString() && !['admin','super_admin'].includes(req.user.role))
        return res.status(403).json({ success: false, message: 'Not authorized' });
      reel.isDeleted = true; await reel.save();
      res.json({ success: true });
    } catch (e) { next(e); }
  },
};

// ─── MESSAGE ──────────────────────────────────────────────────────────────────
exports.msgCtrl = {
  async getConversations(req, res, next) {
    try {
      const convs = await Conversation.find({ participants: req.user._id })
        .populate('participants', 'username avatar isOnline lastSeen isVerified')
        .populate('lastMessage')
        .sort({ updatedAt: -1 });
      res.json({ success: true, conversations: convs });
    } catch (e) { next(e); }
  },
  async getOrCreate(req, res, next) {
    try {
      let conv = await Conversation.findOne({ participants: { $all: [req.user._id, req.params.userId] } })
        .populate('participants', 'username avatar isOnline isVerified');
      if (!conv) {
        conv = await Conversation.create({ participants: [req.user._id, req.params.userId] });
        conv = await conv.populate('participants', 'username avatar isOnline isVerified');
      }
      res.json({ success: true, conversation: conv });
    } catch (e) { next(e); }
  },
  async getMessages(req, res, next) {
    try {
      const { page = 1, limit = 30 } = req.query;
      const msgs = await Message.find({ conversation: req.params.convId, isDeleted: false })
        .sort({ createdAt: -1 }).limit(+limit).skip((+page-1)*+limit)
        .populate('sender', 'username avatar');
      res.json({ success: true, messages: msgs.reverse() });
    } catch (e) { next(e); }
  },
  async send(req, res, next) {
    try {
      const { text = '', receiverId } = req.body;
      if (!receiverId) return res.status(400).json({ success: false, message: 'receiverId required' });
      const msg = await Message.create({
        conversation: req.params.convId,
        sender: req.user._id,
        receiver: receiverId,
        text: xss(text),
        image: req.file ? { url: req.file.path } : undefined
      });
      await Conversation.findByIdAndUpdate(req.params.convId, { lastMessage: msg._id, updatedAt: new Date() });
      const populated = await msg.populate('sender', 'username avatar');
      req.io?.to(receiverId.toString()).emit('new_message', populated);
      req.io?.to(req.user._id.toString()).emit('new_message', populated);
      // Notify recipient
      await notify(receiverId, req.user._id, 'system', { message: `${req.user.username} sent you a message` }, req.io);
      res.status(201).json({ success: true, message: populated });
    } catch (e) { next(e); }
  },
  async markRead(req, res, next) {
    try {
      await Message.updateMany({ conversation: req.params.convId, receiver: req.user._id, isRead: false }, { isRead: true, readAt: new Date() });
      res.json({ success: true });
    } catch (e) { next(e); }
  },
};

// ─── NOTIFICATION ─────────────────────────────────────────────────────────────
exports.notifCtrl = {
  async getAll(req, res, next) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const notifs = await Notification.find({ recipient: req.user._id })
        .sort({ createdAt: -1 }).limit(+limit).skip((+page-1)*+limit)
        .populate('sender', 'username avatar isVerified')
        .populate('post', 'media')
        .populate('reel', 'video');
      const unread = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
      res.json({ success: true, notifications: notifs, unreadCount: unread });
    } catch (e) { next(e); }
  },
  async markRead(req, res, next) {
    try {
      await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
      res.json({ success: true });
    } catch (e) { next(e); }
  },
};

// ─── REPORT ───────────────────────────────────────────────────────────────────
exports.reportCtrl = {
  async create(req, res, next) {
    try {
      const report = await Report.create({ reporter: req.user._id, ...req.body });
      res.status(201).json({ success: true, report });
    } catch (e) { next(e); }
  },
};

// ─── ADMIN ────────────────────────────────────────────────────────────────────
exports.adminCtrl = {
  async dashboard(req, res, next) {
    try {
      const [users, posts, reels, pendingReports, activeAds] = await Promise.all([
        User.countDocuments(), Post.countDocuments({ isDeleted: false }), Reel.countDocuments({ isDeleted: false }),
        Report.countDocuments({ status: 'pending' }), Ad.countDocuments({ isActive: true }),
      ]);
      const recentUsers   = await User.find().sort({ createdAt: -1 }).limit(5).select('username avatar role createdAt isVerified');
      const recentReports = await Report.find({ status: 'pending' }).sort({ createdAt: -1 }).limit(5).populate('reporter', 'username avatar');
      res.json({ success: true, stats: { users, posts, reels, pendingReports, activeAds }, recentUsers, recentReports });
    } catch (e) { next(e); }
  },
  async getUsers(req, res, next) {
    try {
      const { page = 1, limit = 20, role, status, search } = req.query;
      const f = {};
      if (role) f.role = role;
      if (status === 'banned') f.isBanned = true;
      if (status === 'active') f.isBanned = false;
      if (search) f.$or = [{ username: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
      const users = await User.find(f).select('-password').sort({ createdAt: -1 }).limit(+limit).skip((+page-1)*+limit);
      const total = await User.countDocuments(f);
      res.json({ success: true, users, total, pages: Math.ceil(total/+limit) });
    } catch (e) { next(e); }
  },
  async createAdmin(req, res, next) {
    try {
      const { username, email, password, role, forcePasswordChange } = req.body;
      if (!['admin','moderator'].includes(role) || (role === 'admin' && req.user.role !== 'super_admin'))
        return res.status(403).json({ success: false, message: 'Cannot assign this role' });
      const user = await User.create({ username, email, password, role, isEmailVerified: true, forcePasswordChange: !!forcePasswordChange });
      res.status(201).json({ success: true, user });
    } catch (e) { next(e); }
  },
  async updateUser(req, res, next) {
    try {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ success: false, message: 'Not found' });
      if (user.role === 'super_admin' && req.user.role !== 'super_admin') return res.status(403).json({ success: false, message: 'Cannot modify super admin' });
      const allowed = ['isBanned','banReason','isVerified','role','isActive','forcePasswordChange'];
      allowed.forEach(k => { if (req.body[k] !== undefined) user[k] = req.body[k]; });
      await user.save();
      await ActivityLog.create({ admin: req.user._id, action: 'update_user', targetType: 'user', targetId: user._id, details: req.body });
      res.json({ success: true, user });
    } catch (e) { next(e); }
  },
  async deleteUser(req, res, next) {
    try {
      const user = await User.findById(req.params.id);
      if (!user || user.role === 'super_admin') return res.status(403).json({ success: false, message: 'Cannot delete' });
      await user.deleteOne();
      await ActivityLog.create({ admin: req.user._id, action: 'delete_user', targetType: 'user', targetId: req.params.id });
      res.json({ success: true });
    } catch (e) { next(e); }
  },
  async getPosts(req, res, next) {
    try {
      const { page = 1, limit = 20, flagged } = req.query;
      const f = { isDeleted: false };
      if (flagged === 'true') f.isFlagged = true;
      const posts = await Post.find(f).sort({ createdAt: -1 }).limit(+limit).skip((+page-1)*+limit).populate('author', 'username avatar');
      const total = await Post.countDocuments(f);
      res.json({ success: true, posts, total });
    } catch (e) { next(e); }
  },
  async getReels(req, res, next) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const reels = await Reel.find({ isDeleted: false }).sort({ createdAt: -1 }).limit(+limit).skip((+page-1)*+limit).populate('author', 'username avatar');
      const total = await Reel.countDocuments({ isDeleted: false });
      res.json({ success: true, reels, total });
    } catch (e) { next(e); }
  },
  async getReports(req, res, next) {
    try {
      const { page = 1, limit = 20, status } = req.query;
      const f = status ? { status } : {};
      const reports = await Report.find(f).sort({ createdAt: -1 }).limit(+limit).skip((+page-1)*+limit).populate('reporter', 'username avatar');
      const total = await Report.countDocuments(f);
      res.json({ success: true, reports, total });
    } catch (e) { next(e); }
  },
  async reviewReport(req, res, next) {
    try {
      const r = await Report.findByIdAndUpdate(req.params.id, { status: req.body.status, reviewNote: req.body.reviewNote, reviewedBy: req.user._id }, { new: true });
      res.json({ success: true, report: r });
    } catch (e) { next(e); }
  },
  async getLogs(req, res, next) {
    try {
      const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(100).populate('admin', 'username avatar role');
      res.json({ success: true, logs });
    } catch (e) { next(e); }
  },
  async getScripts(req, res, next) { try { res.json({ success: true, scripts: await AdminScript.find().populate('createdBy', 'username') }); } catch (e) { next(e); } },
  async createScript(req, res, next) { try { res.status(201).json({ success: true, script: await AdminScript.create({ ...req.body, createdBy: req.user._id }) }); } catch (e) { next(e); } },
  async updateScript(req, res, next) { try { res.json({ success: true, script: await AdminScript.findByIdAndUpdate(req.params.id, req.body, { new: true }) }); } catch (e) { next(e); } },
  async deleteScript(req, res, next) { try { await AdminScript.findByIdAndDelete(req.params.id); res.json({ success: true }); } catch (e) { next(e); } },
  async getAds(req, res, next) { try { res.json({ success: true, ads: await Ad.find().populate('createdBy', 'username').sort({ createdAt: -1 }) }); } catch (e) { next(e); } },
  async createAd(req, res, next) { try { res.status(201).json({ success: true, ad: await Ad.create({ ...req.body, createdBy: req.user._id }) }); } catch (e) { next(e); } },
  async updateAd(req, res, next) { try { res.json({ success: true, ad: await Ad.findByIdAndUpdate(req.params.id, req.body, { new: true }) }); } catch (e) { next(e); } },
  async deleteAd(req, res, next) { try { await Ad.findByIdAndDelete(req.params.id); res.json({ success: true }); } catch (e) { next(e); } },
  async adAnalytics(req, res, next) {
    try {
      const ads = await Ad.find().select('title impressions clicks type placement isActive');
      const totalImpressions = ads.reduce((a,b) => a + b.impressions, 0);
      const totalClicks      = ads.reduce((a,b) => a + b.clicks, 0);
      res.json({ success: true, ads, totalImpressions, totalClicks, ctr: totalImpressions ? ((totalClicks/totalImpressions)*100).toFixed(2) : 0 });
    } catch (e) { next(e); }
  },
};

// ─── ADS (PUBLIC) ─────────────────────────────────────────────────────────────
exports.adCtrl = {
  async getActive(req, res, next) {
    try {
      const { placement } = req.query;
      const f = { isActive: true, 'schedule.start': { $lte: new Date() }, $or: [{ 'schedule.end': null }, { 'schedule.end': { $gte: new Date() } }] };
      if (placement) f.placement = placement;
      const ads = await Ad.find(f).select('-createdBy');
      res.json({ success: true, ads });
    } catch (e) { next(e); }
  },
  async impression(req, res, next) { try { await Ad.findByIdAndUpdate(req.params.id, { $inc: { impressions: 1 } }); res.json({ success: true }); } catch (e) { next(e); } },
  async click(req, res, next)      { try { await Ad.findByIdAndUpdate(req.params.id, { $inc: { clicks: 1 } });      res.json({ success: true }); } catch (e) { next(e); } },
};
