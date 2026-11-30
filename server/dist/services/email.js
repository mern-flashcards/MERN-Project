"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendVerificationEmail = sendVerificationEmail;
exports.sendPasswordResetEmail = sendPasswordResetEmail;
const { google } = require('googleapis');
function getGmailClient() {
    const emailUser = process.env.EMAIL_USER;
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    if (!emailUser || !clientId || !clientSecret || !refreshToken) {
        throw new Error('Email configuration is missing from .env');
    }
    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
    oauth2Client.setCredentials({
        refresh_token: refreshToken
    });
    return {
        emailUser,
        gmail: google.gmail({
            version: 'v1',
            auth: oauth2Client
        })
    };
}
function sendEmail(to, subject, html) {
    return __awaiter(this, void 0, void 0, function* () {
        const { emailUser, gmail } = getGmailClient();
        const message = [
            `From: "Flashcards" <${emailUser}>`,
            `To: ${to}`,
            `Subject: ${subject}`,
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            '',
            html
        ].join('\r\n');
        const encodedMessage = Buffer
            .from(message)
            .toString('base64url');
        yield gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: encodedMessage
            }
        });
    });
}
function sendVerificationEmail(email, token) {
    return __awaiter(this, void 0, void 0, function* () {
        const frontendUrl = process.env.FRONTEND_URL;
        if (!frontendUrl) {
            throw new Error('FRONTEND_URL is missing from .env');
        }
        const verificationLink = `${frontendUrl.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(token)}`;
        yield sendEmail(email, 'Verify your Flashcards account', `
      <h2>Welcome to Flashcards!</h2>
      <p>Please click the link below to verify your email address.</p>
      <a href="${verificationLink}">Verify My Email</a>
      <p>This link will expire after 24 hours.</p>
    `);
    });
}
function sendPasswordResetEmail(email, token) {
    return __awaiter(this, void 0, void 0, function* () {
        const frontendUrl = process.env.FRONTEND_URL;
        if (!frontendUrl) {
            throw new Error('FRONTEND_URL is missing from .env');
        }
        const resetLink = `${frontendUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;
        yield sendEmail(email, 'Reset your Flashcards password', `
      <h2>Password Reset</h2>
      <p>We received a request to reset your Flashcards password.</p>
      <p>Click the link below to choose a new password:</p>
      <a href="${resetLink}">Reset My Password</a>
      <p>This link will expire after 1 hour.</p>
      <p>If you did not request this, you can ignore this email.</p>
    `);
    });
}
//# sourceMappingURL=email.js.map