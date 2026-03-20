const mongoose = require('mongoose');

const replySchema = new mongoose.Schema({
  user:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  text:  { type: String, maxlength: 300 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

const commentSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text:    { type: String, required: true, maxlength: 500 },
  likes:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  replies: [replySchema],
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  author:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  media: [{
    url:      { type: String, required: true },
    publicId: String,
    type:     { type: String, enum: ['image','video'], default: 'image' },
  }],
  caption:    { type: String, maxlength: 2200, default: '' },
  hashtags:   [String],
  location:   { type: String, default: '' },
  likes:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments:   [commentSchema],
  savedBy:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  views:      { type: Number, default: 0 },
  shares:     { type: Number, default: 0 },
  visibility: { type: String, enum: ['public','followers','private'], default: 'public' },
  isDeleted:  { type: Boolean, default: false },
  isFlagged:  { type: Boolean, default: false },
}, { timestamps: true });

postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ hashtags: 1 });

module.exports = mongoose.model('Post', postSchema);
