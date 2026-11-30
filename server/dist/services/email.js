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
const googleapis_1 = require("googleapis");
function sendVerificationEmail(email, token) {
    return __awaiter(this, void 0, void 0, function* () {
        const frontendUrl = process.env.FRONTEND_URL;
        const emailUser = process.env.EMAIL_USER;
        const clientId = process.env.GOOGLE_CLIENT_ID;
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
        if (!frontendUrl ||
            !emailUser ||
            !clientId ||
            !clientSecret ||
            !refreshToken) {
            throw new Error('Email configuration is missing from .env');
        }
        const oauth2Client = new googleapis_1.google.auth.OAuth2(clientId, clientSecret);
        oauth2Client.setCredentials({
            refresh_token: refreshToken
        });
        const gmail = googleapis_1.google.gmail({
            version: 'v1',
            auth: oauth2Client
        });
        const verificationLink = `${frontendUrl}/verify-email?token=${token}`;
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
        yield gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: encodedMessage
            }
        });
    });
}
//# sourceMappingURL=email.js.map