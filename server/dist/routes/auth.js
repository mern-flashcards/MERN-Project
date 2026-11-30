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
const User_js_1 = __importDefault(require("../models/User.js"));
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = require("crypto");
const email_js_1 = require("../services/email.js");
const jwt = require('jsonwebtoken');
const router = (0, express_1.Router)();
// Registers a new user
router.post('/register', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { firstName, lastName, email, login, password } = req.body;
        if (!firstName || !lastName || !email || !login || !password) {
            res.status(400).json({
                message: 'Missing one or more required fields'
            });
            return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        const byEmail = yield User_js_1.default.findOne({ email: normalizedEmail });
        if (byEmail) {
            res.status(403).json({
                message: 'Email is already in use'
            });
            return;
        }
        const byLogin = yield User_js_1.default.findOne({ login: login.trim() });
        if (byLogin) {
            res.status(403).json({
                message: 'Username is already in use'
            });
            return;
        }
        const verificationToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const hashedToken = (0, crypto_1.createHash)('sha256')
            .update(verificationToken)
            .digest('hex');
        const hashedPassword = yield bcryptjs_1.default.hash(password, 10);
        const newUser = yield User_js_1.default.create({
            firstName,
            lastName,
            email: normalizedEmail,
            login: login.trim(),
            password: hashedPassword,
            role: 'user',
            isVerified: false,
            verificationToken: hashedToken,
            verificationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
        });
        try {
            yield (0, email_js_1.sendVerificationEmail)(normalizedEmail, verificationToken);
        }
        catch (emailError) {
            yield User_js_1.default.findByIdAndDelete(newUser._id);
            throw emailError;
        }
        res.status(201).json({
            message: 'Account created. Please check your email to verify your account.'
        });
    }
    catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({
            message: 'Unable to create account or send verification email'
        });
    }
}));
// Resends an email verification link using an email address
router.post('/resend-verification', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email } = req.body;
        if (!email || typeof email !== 'string') {
            res.status(400).json({
                message: 'Email address is required'
            });
            return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        const user = yield User_js_1.default.findOne({ email: normalizedEmail });
        if (!user || user.isVerified) {
            res.status(200).json({
                message: 'If an unverified account exists with that email, a verification link will be sent.'
            });
            return;
        }
        const verificationToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const hashedToken = (0, crypto_1.createHash)('sha256')
            .update(verificationToken)
            .digest('hex');
        user.verificationToken = hashedToken;
        user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
        yield user.save();
        yield (0, email_js_1.sendVerificationEmail)(normalizedEmail, verificationToken);
        res.status(200).json({
            message: 'A new verification email has been sent.'
        });
    }
    catch (err) {
        console.error('Resend verification error:', err);
        res.status(500).json({
            message: 'Unable to send verification email'
        });
    }
}));
// Resends an email verification link using a username
router.post('/resend-verification-by-login', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { login } = req.body;
        if (!login || typeof login !== 'string') {
            res.status(400).json({
                message: 'Username is required'
            });
            return;
        }
        const user = yield User_js_1.default.findOne({ login: login.trim() });
        if (!user || user.isVerified || !user.email) {
            res.status(200).json({
                message: 'If an unverified account exists, a verification email will be sent.'
            });
            return;
        }
        const verificationToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const hashedToken = (0, crypto_1.createHash)('sha256')
            .update(verificationToken)
            .digest('hex');
        user.verificationToken = hashedToken;
        user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
        yield user.save();
        yield (0, email_js_1.sendVerificationEmail)(user.email, verificationToken);
        res.status(200).json({
            message: 'A new verification email has been sent. Please check your inbox.'
        });
    }
    catch (err) {
        console.error('Resend verification by username error:', err);
        res.status(500).json({
            message: 'Unable to send verification email'
        });
    }
}));
// Verifies a user's email address
router.get('/verify-email', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const token = req.query.token;
        if (typeof token !== 'string' || !token) {
            res.status(400).json({
                message: 'Verification token is missing or invalid'
            });
            return;
        }
        const hashedToken = (0, crypto_1.createHash)('sha256')
            .update(token)
            .digest('hex');
        const user = yield User_js_1.default.findOne({
            verificationToken: hashedToken,
            verificationTokenExpires: { $gt: new Date() }
        });
        if (!user) {
            res.status(400).json({
                message: 'Verification link is invalid or has expired'
            });
            return;
        }
        user.isVerified = true;
        user.verificationToken = null;
        user.verificationTokenExpires = null;
        yield user.save();
        res.status(200).json({
            message: 'Email successfully verified. You can now log in.'
        });
    }
    catch (err) {
        console.error('Email verification error:', err);
        res.status(500).json({
            message: 'Unable to verify email'
        });
    }
}));
// Sends a password reset link
router.post('/forgot-password', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { email } = req.body;
        if (!email || typeof email !== 'string' || !email.trim()) {
            res.status(400).json({
                message: 'Email address is required'
            });
            return;
        }
        const normalizedEmail = email.trim().toLowerCase();
        const user = yield User_js_1.default.findOne({ email: normalizedEmail });
        const genericMessage = 'If an account exists with that email, a password reset link will be sent.';
        if (!user || !user.isVerified || !user.email) {
            res.status(200).json({ message: genericMessage });
            return;
        }
        const resetToken = (0, crypto_1.randomBytes)(32).toString('hex');
        const hashedToken = (0, crypto_1.createHash)('sha256')
            .update(resetToken)
            .digest('hex');
        user.resetPasswordToken = hashedToken;
        user.resetPasswordTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
        yield user.save();
        yield (0, email_js_1.sendPasswordResetEmail)(user.email, resetToken);
        res.status(200).json({ message: genericMessage });
    }
    catch (err) {
        console.error('Forgot password error:', err);
        res.status(500).json({
            message: 'Unable to send password reset email. Please try again.'
        });
    }
}));
// Resets a user's password using a valid reset token
router.post('/reset-password', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { token, password } = req.body;
        if (!token || typeof token !== 'string') {
            res.status(400).json({
                message: 'Password reset token is missing or invalid'
            });
            return;
        }
        if (!password || typeof password !== 'string' || password.length < 8) {
            res.status(400).json({
                message: 'Password must be at least 8 characters long'
            });
            return;
        }
        const hashedToken = (0, crypto_1.createHash)('sha256')
            .update(token)
            .digest('hex');
        const user = yield User_js_1.default.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordTokenExpires: { $gt: new Date() }
        });
        if (!user) {
            res.status(400).json({
                message: 'Password reset link is invalid or has expired'
            });
            return;
        }
        user.password = yield bcryptjs_1.default.hash(password, 10);
        user.resetPasswordToken = null;
        user.resetPasswordTokenExpires = null;
        yield user.save();
        res.status(200).json({
            message: 'Password successfully reset. You can now log in.'
        });
    }
    catch (err) {
        console.error('Reset password error:', err);
        res.status(500).json({
            message: 'Unable to reset password. Please try again.'
        });
    }
}));
// Logs a user in and issues a JWT
router.post('/login', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { login, password } = req.body;
        if (!login || !password) {
            res.status(400).json({
                message: 'Username and password are required'
            });
            return;
        }
        const user = yield User_js_1.default.findOne({ login });
        if (!user) {
            res.status(401).json({
                message: 'Invalid username or password'
            });
            return;
        }
        if (user.isDisabled) {
            res.status(403).json({
                message: 'This account has been disabled'
            });
            return;
        }
        const isHashed = /^\$2[aby]\$/.test(user.password);
        let auth = false;
        if (isHashed) {
            auth = yield bcryptjs_1.default.compare(password, user.password);
        }
        else {
            auth = password === user.password;
            if (auth) {
                user.password = yield bcryptjs_1.default.hash(password, 10);
                yield user.save();
            }
        }
        if (!auth) {
            res.status(401).json({
                message: 'Invalid username or password'
            });
            return;
        }
        if (!user.isVerified) {
            res.status(403).json({
                message: 'Please verify your email address before logging in'
            });
            return;
        }
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            res.status(500).json({
                message: 'JWT configuration is missing'
            });
            return;
        }
        const token = jwt.sign({
            userId: user._id.toString(),
            role: user.role
        }, secret, {
            expiresIn: '24h'
        });
        const userRecord = user.toObject();
        delete userRecord.password;
        delete userRecord.resetPasswordToken;
        delete userRecord.resetPasswordTokenExpires;
        delete userRecord.verificationToken;
        delete userRecord.verificationTokenExpires;
        res.status(200).json(Object.assign(Object.assign({}, userRecord), { token }));
    }
    catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
        });
    }
}));
// Logs a user out
router.post('/logout', (req, res) => {
    res.clearCookie('token');
    res.status(200).json({
        message: 'User successfully logged out'
    });
});
exports.default = router;
//# sourceMappingURL=auth.js.map