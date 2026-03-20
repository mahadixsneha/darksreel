const crypto = require('crypto');
const User   = require('../models/User');
const { sendEmail, otpEmail, resetEmail } = require('../utils/sendEmail');

const sendToken = (user, status, res) => {
  const token = user.generateToken();
  const days  = Number(process.env.COOKIE_EXPIRE) || 30;
  res.cookie('token', token, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    expires:  new Date(Date.now() + days * 86400 * 1000),
  });
  const u = user.toObject(); delete u.password;
  res.status(status).json({ success: true, token, user: u });
};

// Send email in background — never block the response
const sendEmailBackground = (opts) => {
  sendEmail(opts).catch(e => console.warn('Background email error:', e.message));
};

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { username, email, password, fullName } = req.body;
    if (!username || !email || !password)
      return res.status(400).json({ success: false, message: 'All fields required' });

    const dup = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (dup) return res.status(400).json({
      success: false,
      message: dup.email === email.toLowerCase() ? 'Email already used' : 'Username taken',
    });

    const user = await User.create({ username, email, password, fullName });
    const otp  = user.generateOTP();
    await user.save();

    // Send OTP email in background — don't await, don't block
    sendEmailBackground({
      to: user.email,
      subject: 'Verify your MrDevilEx account',
      html: otpEmail(user.username, otp),
    });

    sendToken(user, 201, res);
  } catch (err) { next(err); }
};

// POST /api/auth/verify-email
exports.verifyEmail = async (req, res, next) => {
  try {
    const { otp } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.emailOTP !== otp || !user.emailOTPExpiry || user.emailOTPExpiry.getTime() < Date.now())
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    user.isEmailVerified = true;
    user.emailOTP = undefined;
    user.emailOTPExpiry = undefined;
    await user.save();
    res.json({ success: true, message: 'Email verified!' });
  } catch (err) { next(err); }
};

// POST /api/auth/resend-otp
exports.resendOTP = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const otp  = user.generateOTP();
    await user.save();
    sendEmailBackground({
      to: user.email,
      subject: 'New OTP - MrDevilEx',
      html: otpEmail(user.username, otp),
    });
    res.json({ success: true, message: 'OTP sent' });
  } catch (err) { next(err); }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { emailOrUsername, password } = req.body;
    if (!emailOrUsername || !password)
      return res.status(400).json({ success: false, message: 'Credentials required' });

    const user = await User.findOne({
      $or: [{ email: emailOrUsername.toLowerCase() }, { username: emailOrUsername }],
    }).select('+password');

    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });
    if (user.isBanned) return res.status(403).json({ success: false, message: `Account banned: ${user.banReason}` });
    if (!(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid credentials' });

    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();
    sendToken(user, 200, res);
  } catch (err) { next(err); }
};

// POST /api/auth/logout
exports.logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { isOnline: false, lastSeen: new Date() });
    res.cookie('token', '', { expires: new Date(0), httpOnly: true });
    res.json({ success: true, message: 'Logged out' });
  } catch (err) { next(err); }
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email?.toLowerCase() });
    if (!user) return res.status(404).json({ success: false, message: 'No account with that email' });
    const token = user.generateResetToken();
    await user.save();
    const url = `${process.env.CLIENT_URL}/reset-password/${token}`;
    sendEmailBackground({
      to: user.email,
      subject: 'Reset Password - MrDevilEx',
      html: resetEmail(user.username, url),
    });
    res.json({ success: true, message: 'Reset email sent' });
  } catch (err) { next(err); }
};

// PUT /api/auth/reset-password/:token
exports.resetPassword = async (req, res, next) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user   = await User.findOne({ resetToken: hashed, resetExpiry: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    user.password = req.body.password;
    user.resetToken = undefined;
    user.resetExpiry = undefined;
    user.forcePasswordChange = false;
    await user.save();
    sendToken(user, 200, res);
  } catch (err) { next(err); }
};

// GET /api/auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('following', 'username avatar isOnline isVerified')
      .populate('followers', 'username avatar isOnline isVerified');
    res.json({ success: true, user });
  } catch (err) { next(err); }
};
