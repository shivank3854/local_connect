import nodemailer from 'nodemailer';
import { env } from '../config/env';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

let transporter: nodemailer.Transporter | null = null;

const getTransporter = (): nodemailer.Transporter | null => {
  if (transporter) return transporter;
  if (!env.email.host || !env.email.user || !env.email.pass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.secure,
    auth: {
      user: env.email.user,
      pass: env.email.pass,
    },
  });
  return transporter;
};

export const sendEmail = async (options: SendEmailOptions): Promise<{ delivered: boolean; mode: 'smtp' | 'log' }> => {
  const mailer = getTransporter();
  if (!mailer || env.isTest) {
    if (!env.isTest) {
      console.log(
        `[EMAIL-LOG] SMTP not configured. To: ${options.to} | Subject: ${options.subject}\n${options.text || ''}`
      );
    }
    return { delivered: false, mode: 'log' };
  }

  try {
    await mailer.sendMail({
      from: env.email.from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    return { delivered: true, mode: 'smtp' };
  } catch (error) {
    console.error('[EMAIL] Failed to send email:', error instanceof Error ? error.message : error);
    return { delivered: false, mode: 'log' };
  }
};

export const sendVerificationEmail = async (email: string, name: string, token: string) => {
  const verifyUrl = `${env.clientUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: email,
    subject: 'Verify your Local Connect email address',
    text: `Hello ${name}, verify your email by visiting: ${verifyUrl}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#1e3a8a;margin-top:0;">Welcome to Local Connect, ${name}!</h2>
        <p style="color:#334155;">Please verify your email address to activate all marketplace features.</p>
        <a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#0d9488;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;margin:12px 0;">Verify Email</a>
        <p style="color:#64748b;font-size:13px;">Or copy this link: ${verifyUrl}</p>
      </div>
    `,
  });
};

export const sendPasswordResetEmail = async (email: string, name: string, token: string) => {
  const resetUrl = `${env.clientUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to: email,
    subject: 'Reset your Local Connect password',
    text: `Hello ${name}, reset your password using this link (valid for 1 hour): ${resetUrl}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#1e3a8a;margin-top:0;">Password Reset Request</h2>
        <p style="color:#334155;">Hello ${name}, click the button below to set a new password. This link expires in 1 hour.</p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#1e3a8a;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;margin:12px 0;">Reset Password</a>
        <p style="color:#64748b;font-size:13px;">If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });
};

export const sendBookingEmail = async (params: {
  to: string;
  recipientName: string;
  subject: string;
  headline: string;
  body: string;
  bookingCode: string;
}) => {
  return sendEmail({
    to: params.to,
    subject: params.subject,
    text: `${params.headline}\nBooking ID: ${params.bookingCode}\n${params.body}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#1e3a8a;margin-top:0;">${params.headline}</h2>
        <p style="color:#334155;">Hello ${params.recipientName},</p>
        <p style="color:#334155;">${params.body}</p>
        <div style="background:#f8fafc;padding:12px 16px;border-radius:8px;margin:16px 0;font-size:14px;">
          <strong>Booking ID:</strong> ${params.bookingCode}
        </div>
        <a href="${env.clientUrl}/dashboard" style="display:inline-block;padding:10px 20px;background:#0d9488;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">View in Local Connect</a>
      </div>
    `,
  });
};
