import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export const sendResetOTPEmail = async (email, otp) => {
  // Gmail uses an app password (not the normal account password). Keep the
  // SMTP names as fallbacks so existing deployments continue to work.
  const { host, port, user } = env.mail;
  const pass = host === 'smtp.gmail.com' ? env.mail.pass.replace(/\s/g, '') : env.mail.pass;

  if (!user || !pass) {
    console.warn(
      '[Mailer] Gmail credentials missing. Set GMAIL_USER and GMAIL_APP_PASSWORD in server/.env.'
    );
    return false;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10000,
    socketTimeout: 20000,
  });

  const mailOptions = {
    from: env.mail.from || `"Nickel Bros" <${user}>`,
    to: email,
    subject: 'Your Password Verification Code - Nickel Bros',
    text: `Your Nickel Bros verification code is ${otp}. This code expires in 5 minutes. If you did not request a password reset, ignore this email.`,
    html: `
      <div style="max-width: 500px; margin: 0 auto; padding: 24px; font-family: Arial, sans-serif; background-color: #f9fafb; border-radius: 12px; border: 1px solid #e5e7eb;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h2 style="color: #111827; margin-bottom: 8px;">Nickel Bros</h2>
          <p style="color: #6b7280; font-size: 14px;">Password Reset Verification Code</p>
        </div>
        <div style="background-color: #ffffff; padding: 24px; border-radius: 8px; text-align: center; border: 1px solid #e5e7eb;">
          <p style="color: #374151; font-size: 15px; margin-bottom: 16px;">Use the following 4-digit code to verify your password reset request:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 12px; color: #fca311; margin: 20px 0; padding: 12px; background-color: #fffbe6; border-radius: 8px; display: inline-block;">
            ${otp}
          </div>
          <p style="color: #6b7280; font-size: 13px; margin-top: 16px;">This code will expire in <strong>5 minutes</strong>.</p>
        </div>
        <p style="color: #9ca3af; font-size: 12px; text-align: center; margin-top: 24px;">If you did not request a password reset, please ignore this email.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`[Mailer] Verification email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('[Mailer] Error sending email:', error.message);
    return false;
  }
};
