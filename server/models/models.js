const mongoose = require('mongoose');
const { Schema } = mongoose;

// ─── Story ────────────────────────────────────────────────
const storySchema = new Schema({
  author:  { type: Schema.Types.ObjectId, ref: 'User', required: true },
  media:   { url: String, publicId: String, type: { type: String, enum: ['image','video'], default: 'image' } },
  caption: { type: String, maxlength: 150, default: '' },
  viewers: [{ user: { type: Schema.Types.ObjectId, ref: 'User' }, viewedAt: { type: Date, default: Date.now } }],
  expiresAt: { type: Date, default: () => new Date(Date.now() + 24*3600*1000), index: { expireAfterSeconds: 0 } },
}, { timestamps: true });

// ─── Reel ─────────────────────────────────────────────────
const reelSchema = new Schema({
  author:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
  video:    { url: String, publicId: String, thumbnail: String, duration: Number },
  caption:  { type: String, maxlength: 2200, default: '' },
  hashtags: [String],
  audio:    { name: String, artist: String },
  likes:    [{ type: Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, maxlength: 500 },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    createdAt: { type: Date, default: Date.now },
  }],
  savedBy:       [{ type: Schema.Types.ObjectId, ref: 'User' }],
  views:         { type: Number, default: 0 },
  shares:        { type: Number, default: 0 },
  trendingScore: { type: Number, default: 0 },
  isDeleted:     { type: Boolean, default: false },
  isFlagged:     { type: Boolean, default: false },
}, { timestamps: true });
reelSchema.index({ trendingScore: -1, createdAt: -1 });

// ─── Conversation ─────────────────────────────────────────
const conversationSchema = new Schema({
  participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  lastMessage:  { type: Schema.Types.ObjectId, ref: 'Message' },
}, { timestamps: true });

// ─── Message ──────────────────────────────────────────────
const messageSchema = new Schema({
  conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
  sender:       { type: Schema.Types.ObjectId, ref: 'User', required: true },
  receiver:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
  text:         { type: String, default: '' },
  image:        { url: String, publicId: String },
  isRead:       { type: Boolean, default: false },
  readAt:       Date,
  isDeleted:    { type: Boolean, default: false },
}, { timestamps: true });
messageSchema.index({ conversation: 1, createdAt: -1 });

// ─── Notification ─────────────────────────────────────────
const notificationSchema = new Schema({
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sender:    { type: Schema.Types.ObjectId, ref: 'User' },
  type:      { type: String, enum: ['like','comment','follow','follow_request','mention','reel_like','system'], required: true },
  post:      { type: Schema.Types.ObjectId, ref: 'Post' },
  reel:      { type: Schema.Types.ObjectId, ref: 'Reel' },
  message:   { type: String, default: '' },
  isRead:    { type: Boolean, default: false },
}, { timestamps: true });
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

// ─── Ad ───────────────────────────────────────────────────
const adSchema = new Schema({
  title:     { type: String, required: true },
  type:      { type: String, enum: ['banner','popup','video','native'], required: true },
  content:   { type: String, required: true },
  placement: { type: String, enum: ['feed','reels','profile','header','footer','explore'], required: true },
  schedule:  { start: { type: Date, default: Date.now }, end: { type: Date, default: null } },
  frequency: { type: Number, default: 5 },
  isActive:  { type: Boolean, default: true },
  impressions: { type: Number, default: 0 },
  clicks:      { type: Number, default: 0 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ─── AdminScript ──────────────────────────────────────────
const scriptSchema = new Schema({
  name:      { type: String, required: true },
  code:      { type: String, required: true },
  type:      { type: String, enum: ['js','html'], default: 'js' },
  placement: { type: String, enum: ['header','footer','home','explore','profile','reels','all'], default: 'footer' },
  isActive:  { type: Boolean, default: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ─── Report ───────────────────────────────────────────────
const reportSchema = new Schema({
  reporter:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['user','post','reel','comment'], required: true },
  targetId:   { type: Schema.Types.ObjectId, required: true },
  reason:     { type: String, enum: ['spam','harassment','hate_speech','violence','nudity','misinformation','other'], required: true },
  description:{ type: String, maxlength: 500, default: '' },
  status:     { type: String, enum: ['pending','reviewed','resolved','dismissed'], default: 'pending' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  reviewNote: { type: String, default: '' },
}, { timestamps: true });

// ─── ActivityLog ──────────────────────────────────────────
const logSchema = new Schema({
  admin:      { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action:     { type: String, required: true },
  targetType: String,
  targetId:   Schema.Types.ObjectId,
  details:    Schema.Types.Mixed,
  ip:         String,
}, { timestamps: true });

module.exports = {
  Story:        mongoose.model('Story', storySchema),
  Reel:         mongoose.model('Reel', reelSchema),
  Conversation: mongoose.model('Conversation', conversationSchema),
  Message:      mongoose.model('Message', messageSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  Ad:           mongoose.model('Ad', adSchema),
  AdminScript:  mongoose.model('AdminScript', scriptSchema),
  Report:       mongoose.model('Report', reportSchema),
  ActivityLog:  mongoose.model('ActivityLog', logSchema),
};
