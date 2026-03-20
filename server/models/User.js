const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const crypto   = require('crypto');

const userSchema = new mongoose.Schema({
  username:  { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 30 },
  email:     { type: String, required: true, unique: true, lowercase: true },
  password:  { type: String, required: true, minlength: 6, select: false },
  fullName:  { type: String, maxlength: 50, default: '' },
  bio:       { type: String, maxlength: 150, default: '' },
  website:   { type: String, default: '' },
  avatar:    { type: String, default: 'https://api.dicebear.com/7.x/avataaars/svg?seed=default' },
  coverImage:{ type: String, default: '' },
  role:      { type: String, enum: ['user','moderator','admin','super_admin'], default: 'user' },

  isVerified:      { type: Boolean, default: false },
  isEmailVerified: { type: Boolean, default: false },
  isPrivate:       { type: Boolean, default: false },
  isActive:        { type: Boolean, default: true },
  isBanned:        { type: Boolean, default: false },
  banReason:       { type: String, default: '' },
  forcePasswordChange: { type: Boolean, default: false },

  followers:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  followRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  blocked:        [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  savedPosts:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],

  emailOTP:       String,
  emailOTPExpiry: Date,
  resetToken:     String,
  resetExpiry:    Date,

  postsCount: { type: Number, default: 0 },
  isOnline:   { type: Boolean, default: false },
  lastSeen:   { type: Date, default: Date.now },
  theme:      { type: String, enum: ['light','dark'], default: 'dark' },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function(p) { return bcrypt.compare(p, this.password); };

userSchema.methods.generateToken = function() {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '30d' });
};

userSchema.methods.generateOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.emailOTP       = otp;
  this.emailOTPExpiry = Date.now() + 10 * 60 * 1000;
  return otp;
};

userSchema.methods.generateResetToken = function() {
  const token = crypto.randomBytes(32).toString('hex');
  this.resetToken  = crypto.createHash('sha256').update(token).digest('hex');
  this.resetExpiry = Date.now() + 30 * 60 * 1000;
  return token;
};

module.exports = mongoose.model('User', userSchema);
