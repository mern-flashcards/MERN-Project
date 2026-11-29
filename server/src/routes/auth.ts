import User from '../models/User.js';
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';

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

    const by_email = await User.findOne({ email });

    if (by_email) {
      res.status(403).json({
        message: 'Email is already in use'
      });
      return;
    }

    const by_login = await User.findOne({ login });

    if (by_login) {
      res.status(403).json({
        message: 'Username is already in use'
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      firstName,
      lastName,
      email,
      login,
      password: hashedPassword,
      role: 'user'
    });

    res.status(201).json({
      message: 'User successfully created'
    });
  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: 'Internal server error'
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
