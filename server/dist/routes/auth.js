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
        const by_email = yield User_js_1.default.findOne({ email });
        if (by_email) {
            res.status(403).json({
                message: 'Email is already in use'
            });
            return;
        }
        const by_login = yield User_js_1.default.findOne({ login });
        if (by_login) {
            res.status(403).json({
                message: 'Username is already in use'
            });
            return;
        }
        const hashedPassword = yield bcryptjs_1.default.hash(password, 10);
        yield User_js_1.default.create({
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
    }
    catch (err) {
        console.error(err);
        res.status(500).json({
            message: 'Internal server error'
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