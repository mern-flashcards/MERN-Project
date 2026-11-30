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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendVerificationEmail = sendVerificationEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
function sendVerificationEmail(email, token) {
    return __awaiter(this, void 0, void 0, function* () {
        const frontendUrl = process.env.FRONTEND_URL;
        const emailUser = process.env.EMAIL_USER;
        const emailPassword = process.env.EMAIL_APP_PASSWORD;
        if (!frontendUrl || !emailUser || !emailPassword) {
            throw new Error('Email configuration is missing from .env');
        }
        const transporter = nodemailer_1.default.createTransport({
            service: 'gmail',
            auth: {
                user: emailUser,
                pass: emailPassword
            }
        });
        const verificationLink = `${frontendUrl}/verify-email?token=${token}`;
        yield transporter.sendMail({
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
    });
}
//# sourceMappingURL=email.js.map