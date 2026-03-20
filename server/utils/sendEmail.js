const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST || 'smtp.gmail.com',
  port:   Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

const sendEmail = async ({ to, subject, html }) => {
  const info = await transporter.sendMail({
    from: `"${process.env.FROM_NAME || 'MrDevilEx Social'}" <${process.env.FROM_EMAIL || process.env.SMTP_EMAIL}>`,
    to,
    subject,
    html,
  });
  return info;
};

const otpEmail = (username, otp) => `
  <div style="font-family:'Segoe UI',sans-serif;max-width:600px;margin:auto;background:#0d0d0d;color:#fff;padding:40px;border-radius:16px;border:1px solid #ff2d55">
    <h1 style="color:#ff2d55;text-align:center;margin-bottom:4px">😈 MrDevilEx Social</h1>
    <p style="text-align:center;color:#888;margin-top:0">Email Verification</p>
    <p style="margin-top:28px">Hey <strong>${username}</strong>! Your OTP code:</p>
    <div style="background:#1a1a1a;border:2px solid #ff2d55;border-radius:12px;padding:24px;text-align:center;
      font-size:42px;font-weight:900;letter-spacing:12px;color:#ff2d55;margin:20px 0">${otp}</div>
    <p style="color:#666;font-size:13px">⏱ Expires in 10 minutes. Never share this code.</p>
  </div>`;

const resetEmail = (username, url) => `
  <div style="font-family:'Segoe UI',sans-serif;max-width:600px;margin:auto;background:#0d0d0d;color:#fff;padding:40px;border-radius:16px;border:1px solid #ff2d55">
    <h1 style="color:#ff2d55;text-align:center">😈 Password Reset</h1>
    <p>Hey <strong>${username}</strong>, click below to reset your password:</p>
    <a href="${url}" style="display:block;text-align:center;background:#ff2d55;color:#fff;padding:14px 28px;
      border-radius:10px;text-decoration:none;font-weight:700;font-size:16px;margin:24px 0">Reset Password</a>
    <p style="color:#666;font-size:13px">⏱ Link expires in 30 minutes. Ignore if you didn't request this.</p>
  </div>`;

module.exports = { sendEmail, otpEmail, resetEmail };
