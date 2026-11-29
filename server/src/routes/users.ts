
import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

import User from '../models/User';
import Class from '../models/Class';
import { authenticate, authorize } from '../middleware/auth';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}

const router = Router();

// Get all users (admin only)
router.get(
  '/',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const users = await User.find().select('-password');
      res.status(200).json(users);
    } catch (error) {
      console.error('Error retrieving users:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Change a user's role (admin only)
router.patch(
  '/:userId/role',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      if (!mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }

      if (!['user', 'admin'].includes(role)) {
        res.status(400).json({ error: 'Invalid role' });
        return;
      }

      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { role },
        { new: true, runValidators: true }
      ).select('-password');

      if (!updatedUser) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.status(200).json({
        message: 'User role successfully updated',
        user: updatedUser
      });
    } catch (error) {
      console.error('Error updating user role:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Disable or enable a user (admin only)
router.patch(
  '/:userId/disable',
  authenticate,
  authorize('admin'),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const { isDisabled } = req.body;

      if (!mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }

      if (typeof isDisabled !== 'boolean') {
        res.status(400).json({
          error: 'isDisabled must be true or false'
        });
        return;
      }

      if (req.user?.userId === userId && isDisabled) {
        res.status(400).json({
          error: 'You cannot disable your own account'
        });
        return;
      }

      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { isDisabled },
        { new: true }
      ).select('-password');

      if (!updatedUser) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.status(200).json({
        message: isDisabled ? 'User disabled' : 'User enabled',
        user: updatedUser
      });
    } catch (error) {
      console.error('Error changing user status:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Delete a user (admin only)
router.delete(
  '/:userId',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(userId)) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }

      const user = await User.findById(userId);

      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      await Class.updateMany(
        { members: userId },
        { $pull: { members: userId } }
      );

      await User.findByIdAndDelete(userId);

      res.status(200).json({
        message: 'User successfully deleted'
      });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Add a student to a class using their MongoDB IDs
router.post(
  '/:userId/classes/:classId',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId, classId } = req.params;

      if (
        !mongoose.Types.ObjectId.isValid(userId) ||
        !mongoose.Types.ObjectId.isValid(classId)
      ) {
        res.status(400).json({
          error: 'Invalid user ID or class ID'
        });
        return;
      }

      const user = await User.findById(userId);

      if (!user) {
        res.status(404).json({
          error: 'Student not found'
        });
        return;
      }

      const classroom = await Class.findById(classId);

      if (!classroom) {
        res.status(404).json({
          error: 'Class not found'
        });
        return;
      }

      await User.findByIdAndUpdate(userId, {
        $addToSet: { classes: classId }
      });

      await Class.findByIdAndUpdate(classId, {
        $addToSet: { members: userId }
      });

      const updatedUser = await User.findById(userId)
        .select('-password');

      res.status(200).json({
        message: 'Student successfully added to class',
        user: updatedUser
      });
    } catch (error) {
      console.error('Error adding student to class:', error);
      res.status(500).json({
        error: 'Internal server error'
      });
    }
  }
);

export default router;
