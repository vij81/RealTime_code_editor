const nodemailer = require('nodemailer');

let transporter = null;

const initializeTransporter = () => {
  if (transporter) return transporter;

  const host = process.env.EMAIL_HOST;
  const port = parseInt(process.env.EMAIL_PORT || '587', 10);
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASSWORD;

  if (!host || !user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for other ports
    auth: {
      user,
      pass,
    },
  });

  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredTransporter = initializeTransporter();

  if (!configuredTransporter) {
    // No email configuration - development fallback
    if (!isProduction) {
      console.log('=====================================');
      console.log('EMAIL NOT CONFIGURED - DEV MODE');
      console.log('=====================================');
      console.log('To:', to);
      console.log('Subject:', subject);
      console.log('HTML length:', html?.length || 0);
      console.log('=====================================');
      return true; // Pretend success in development
    }
    console.error('Email not configured: EMAIL_HOST, EMAIL_USER, EMAIL_PASSWORD required');
    return false;
  }

  try {
    const from = process.env.EMAIL_FROM || `CodeSync <${process.env.EMAIL_USER}>`;

    const info = await configuredTransporter.sendMail({
      from,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
    });

    console.log('Email sent:', info.messageId);
    return true;
  } catch (error) {
    console.error('Failed to send email:', error.message);
    return false;
  }
};

module.exports = { sendEmail };