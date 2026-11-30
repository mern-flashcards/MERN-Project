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
const express_1 = require("express");
const mongoose_1 = __importDefault(require("mongoose"));
const User_1 = __importDefault(require("../models/User"));
const Class_1 = __importDefault(require("../models/Class"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Get all users (admin only)
router.get('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const users = yield User_1.default.find().select('-password');
        res.status(200).json(users);
    }
    catch (error) {
        console.error('Error retrieving users:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Change a user's role (admin only)
router.patch('/:userId/role', auth_1.authenticate, (0, auth_1.authorize)('admin'), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId } = req.params;
        const { role } = req.body;
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid user ID' });
            return;
        }
        if (!['user', 'admin'].includes(role)) {
            res.status(400).json({ error: 'Invalid role' });
            return;
        }
        const updatedUser = yield User_1.default.findByIdAndUpdate(userId, { role }, { new: true, runValidators: true }).select('-password');
        if (!updatedUser) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.status(200).json({
            message: 'User role successfully updated',
            user: updatedUser
        });
    }
    catch (error) {
        console.error('Error updating user role:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Disable or enable a user (admin only)
router.patch('/:userId/disable', auth_1.authenticate, (0, auth_1.authorize)('admin'), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { userId } = req.params;
        const { isDisabled } = req.body;
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid user ID' });
            return;
        }
        if (typeof isDisabled !== 'boolean') {
            res.status(400).json({
                error: 'isDisabled must be true or false'
            });
            return;
        }
        if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.userId) === userId && isDisabled) {
            res.status(400).json({
                error: 'You cannot disable your own account'
            });
            return;
        }
        const updatedUser = yield User_1.default.findByIdAndUpdate(userId, { isDisabled }, { new: true }).select('-password');
        if (!updatedUser) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.status(200).json({
            message: isDisabled ? 'User disabled' : 'User enabled',
            user: updatedUser
        });
    }
    catch (error) {
        console.error('Error changing user status:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Delete a user (admin only)
router.delete('/:userId', auth_1.authenticate, (0, auth_1.authorize)('admin'), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid user ID' });
            return;
        }
        const user = yield User_1.default.findById(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        yield Class_1.default.updateMany({ members: userId }, { $pull: { members: userId } });
        yield User_1.default.findByIdAndDelete(userId);
        res.status(200).json({
            message: 'User successfully deleted'
        });
    }
    catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Add a student to a class using their MongoDB IDs
router.post('/:userId/classes/:classId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId, classId } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(userId) ||
            !mongoose_1.default.Types.ObjectId.isValid(classId)) {
            res.status(400).json({
                error: 'Invalid user ID or class ID'
            });
            return;
        }
        const user = yield User_1.default.findById(userId);
        if (!user) {
            res.status(404).json({
                error: 'Student not found'
            });
            return;
        }
        const classroom = yield Class_1.default.findById(classId);
        if (!classroom) {
            res.status(404).json({
                error: 'Class not found'
            });
            return;
        }
        yield User_1.default.findByIdAndUpdate(userId, {
            $addToSet: { classes: classId }
        });
        yield Class_1.default.findByIdAndUpdate(classId, {
            $addToSet: { members: userId }
        });
        const updatedUser = yield User_1.default.findById(userId)
            .select('-password');
        res.status(200).json({
            message: 'Student successfully added to class',
            user: updatedUser
        });
    }
    catch (error) {
        console.error('Error adding student to class:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
}));
exports.default = router;
//# sourceMappingURL=users.js.map