const jwt  = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
  try {
    let token = req.cookies?.token
      || (req.headers.authorization?.startsWith('Bearer ') && req.headers.authorization.split(' ')[1]);

    if (!token) return res.status(401).json({ success: false, message: 'Please login to continue' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user)        return res.status(401).json({ success: false, message: 'User not found' });
    if (user.isBanned) return res.status(403).json({ success: false, message: `Banned: ${user.banReason || 'Policy violation'}` });
    if (!user.isActive) return res.status(403).json({ success: false, message: 'Account deactivated' });

    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

exports.authorize = (...roles) => (req, res, next) => {
  const hierarchy = { user: 0, moderator: 1, admin: 2, super_admin: 3 };
  const needed = Math.min(...roles.map(r => hierarchy[r] ?? 0));
  if ((hierarchy[req.user.role] ?? 0) < needed)
    return res.status(403).json({ success: false, message: 'Access denied' });
  next();
};

exports.optionalAuth = async (req, _, next) => {
  try {
    const token = req.cookies?.token
      || (req.headers.authorization?.startsWith('Bearer ') && req.headers.authorization.split(' ')[1]);
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    }
  } catch {}
  next();
};
