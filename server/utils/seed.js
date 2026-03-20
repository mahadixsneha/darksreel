const User = require('../models/User');

const createSuperAdmin = async () => {
  try {
    const exists = await User.findOne({ role: 'super_admin' });
    if (exists) return;

    await User.create({
      username: process.env.SUPER_ADMIN_USERNAME || 'mrdevilex_admin',
      email:    process.env.SUPER_ADMIN_EMAIL    || 'admin@mrdevilex.com',
      password: process.env.SUPER_ADMIN_PASSWORD || 'Admin@MrDevil2024!',
      fullName: 'MrDevilEx Admin',
      role:     'super_admin',
      isEmailVerified: true,
      isVerified: true,
    });

    console.log('👑 Super Admin created');
    console.log(`   Email: ${process.env.SUPER_ADMIN_EMAIL || 'admin@mrdevilex.com'}`);
    // Fix: Never log password in production
    if (process.env.NODE_ENV !== 'production') {
      console.log(`   Pass:  ${process.env.SUPER_ADMIN_PASSWORD || 'Admin@MrDevil2024!'}`);
    } else {
      console.log('   Pass:  [set via SUPER_ADMIN_PASSWORD env var]');
    }
  } catch (err) {
    console.error('Seed error:', err.message);
  }
};

module.exports = { createSuperAdmin };
