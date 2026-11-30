import nodemailer from 'nodemailer';

export async function sendVerificationEmail(
  email: string,
  token: string
) {
  const frontendUrl = process.env.FRONTEND_URL;
  const emailUser = process.env.EMAIL_USER;
  const emailPassword = process.env.EMAIL_APP_PASSWORD;

  if (!frontendUrl || !emailUser || !emailPassword) {
    throw new Error('Email configuration is missing from .env');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: emailUser,
      pass: emailPassword
    }
  });

  const verificationLink =
    `${frontendUrl}/verify-email?token=${token}`;

  await transporter.sendMail({
    from: `"Flashcards" <${emailUser}>`,
    to: email,
    subject: 'Verify your Flashcards account',
    html: `
      <h2>Welcome to Flashcards!</h2>
      <p>Please click the link below to verify your email address.</p>
      <a href="${verificationLink}">Verify My Email</a>
      <p>This link will expire after 24 hours.</p>
    `
  });
}
