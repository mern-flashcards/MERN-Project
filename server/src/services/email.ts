const { google }: any = require('googleapis');

export async function sendVerificationEmail(
  email: string,
  token: string
) {
  const frontendUrl = process.env.FRONTEND_URL;
  const emailUser = process.env.EMAIL_USER;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (
    !frontendUrl ||
    !emailUser ||
    !clientId ||
    !clientSecret ||
    !refreshToken
  ) {
    throw new Error('Email configuration is missing from .env');
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret
  );

  oauth2Client.setCredentials({
    refresh_token: refreshToken
  });

  const gmail = google.gmail({
    version: 'v1',
    auth: oauth2Client
  });

  const verificationLink =
    `${frontendUrl}/verify-email?token=${token}`;

  const message = [
    `From: "Flashcards" <${emailUser}>`,
    `To: ${email}`,
    'Subject: Verify your Flashcards account',
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    '',
    `
      <h2>Welcome to Flashcards!</h2>
      <p>Please click the link below to verify your email address.</p>
      <a href="${verificationLink}">Verify My Email</a>
      <p>This link will expire after 24 hours.</p>
    `
  ].join('\r\n');

  const encodedMessage = Buffer
    .from(message)
    .toString('base64url');

  await gmail.users.messages.send({
    userId: 'me',
    requestBody: {
      raw: encodedMessage
    }
  });
}
