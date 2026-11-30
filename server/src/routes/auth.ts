
import User from '../models/User.js';
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import {
  sendVerificationEmail,
  sendPasswordResetEmail
} from '../services/email.js';

const jwt = require('jsonwebtoken');

const router = Router();

// Registers a new user
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, login, password } = req.body;

    if (!firstName || !lastName || !email || !login || !password) {
      res.status(400).json({
        message: 'Missing one or more required fields'
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const byEmail = await User.findOne({ email: normalizedEmail });

    if (byEmail) {
      res.status(403).json({
        message: 'Email is already in use'
      });
      return;
    }

    const byLogin = await User.findOne({ login: login.trim() });

    if (byLogin) {
      res.status(403).json({
        message: 'Username is already in use'
      });
      return;
    }

    const verificationToken = randomBytes(32).toString('hex');
    const hashedToken = createHash('sha256')
      .update(verificationToken)
      .digest('hex');

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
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
      await sendVerificationEmail(normalizedEmail, verificationToken);
    } catch (emailError) {
      await User.findByIdAndDelete(newUser._id);
      throw emailError;
    }

    res.status(201).json({
      message: 'Account created. Please check your email to verify your account.'
    });
  } catch (err) {
    console.error('Registration error:', err);

    res.status(500).json({
      message: 'Unable to create account or send verification email'
    });
  }
});

// Resends an email verification link using an email address
router.post('/resend-verification', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      res.status(400).json({
        message: 'Email address is required'
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || user.isVerified) {
      res.status(200).json({
        message: 'If an unverified account exists with that email, a verification link will be sent.'
      });
      return;
    }

    const verificationToken = randomBytes(32).toString('hex');
    const hashedToken = createHash('sha256')
      .update(verificationToken)
      .digest('hex');

    user.verificationToken = hashedToken;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await user.save();
    await sendVerificationEmail(normalizedEmail, verificationToken);

    res.status(200).json({
      message: 'A new verification email has been sent.'
    });
  } catch (err) {
    console.error('Resend verification error:', err);

    res.status(500).json({
      message: 'Unable to send verification email'
    });
  }
});

// Resends an email verification link using a username
router.post('/resend-verification-by-login', async (req: Request, res: Response) => {
  try {
    const { login } = req.body;

    if (!login || typeof login !== 'string') {
      res.status(400).json({
        message: 'Username is required'
      });
      return;
    }

    const user = await User.findOne({ login: login.trim() });

    if (!user || user.isVerified || !user.email) {
      res.status(200).json({
        message: 'If an unverified account exists, a verification email will be sent.'
      });
      return;
    }

    const verificationToken = randomBytes(32).toString('hex');
    const hashedToken = createHash('sha256')
      .update(verificationToken)
      .digest('hex');

    user.verificationToken = hashedToken;
    user.verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await user.save();
    await sendVerificationEmail(user.email, verificationToken);

    res.status(200).json({
      message: 'A new verification email has been sent. Please check your inbox.'
    });
  } catch (err) {
    console.error('Resend verification by username error:', err);

    res.status(500).json({
      message: 'Unable to send verification email'
    });
  }
});

// Verifies a user's email address
router.get('/verify-email', async (req: Request, res: Response) => {
  try {
    const token = req.query.token;

    if (typeof token !== 'string' || !token) {
      res.status(400).json({
        message: 'Verification token is missing or invalid'
      });
      return;
    }

    const hashedToken = createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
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

    await user.save();

    res.status(200).json({
      message: 'Email successfully verified. You can now log in.'
    });
  } catch (err) {
    console.error('Email verification error:', err);

    res.status(500).json({
      message: 'Unable to verify email'
    });
  }
});

// Sends a password reset link
router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string' || !email.trim()) {
      res.status(400).json({
        message: 'Email address is required'
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    const genericMessage =
      'If an account exists with that email, a password reset link will be sent.';

    if (!user || !user.isVerified || !user.email) {
      res.status(200).json({ message: genericMessage });
      return;
    }

    const resetToken = randomBytes(32).toString('hex');
    const hashedToken = createHash('sha256')
      .update(resetToken)
      .digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordTokenExpires = new Date(Date.now() + 60 * 60 * 1000);

    await user.save();
    await sendPasswordResetEmail(user.email, resetToken);

    res.status(200).json({ message: genericMessage });
  } catch (err) {
    console.error('Forgot password error:', err);

    res.status(500).json({
      message: 'Unable to send password reset email. Please try again.'
    });
  }
});

// Resets a user's password using a valid reset token
router.post('/reset-password', async (req: Request, res: Response) => {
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

    const hashedToken = createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordTokenExpires: { $gt: new Date() }
    });

    if (!user) {
      res.status(400).json({
        message: 'Password reset link is invalid or has expired'
      });
      return;
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = null;
    user.resetPasswordTokenExpires = null;

    await user.save();

    res.status(200).json({
      message: 'Password successfully reset. You can now log in.'
    });
  } catch (err) {
    console.error('Reset password error:', err);

    res.status(500).json({
      message: 'Unable to reset password. Please try again.'
    });
  }
});

// Logs a user in and issues a JWT
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { login, password } = req.body;

    if (!login || !password) {
      res.status(400).json({
        message: 'Username and password are required'
      });
      return;
    }

    const user = await User.findOne({ login });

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
      auth = await bcrypt.compare(password, user.password);
    } else {
      auth = password === user.password;

      if (auth) {
        user.password = await bcrypt.hash(password, 10);
        await user.save();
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

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        role: user.role
      },
      secret,
      {
        expiresIn: '24h'
      }
    );

    const userRecord = user.toObject();
    delete userRecord.password;
    delete userRecord.resetPasswordToken;
    delete userRecord.resetPasswordTokenExpires;
    delete userRecord.verificationToken;
    delete userRecord.verificationTokenExpires;

    res.status(200).json({
      ...userRecord,
      token
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: 'Internal server error'
    });
  }
});

// Logs a user out
router.post('/logout', (req: Request, res: Response) => {
  res.clearCookie('token');

  res.status(200).json({
    message: 'User successfully logged out'
  });
});

export default router;
