"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const helpfulnessVoteSchema = new mongoose_1.default.Schema({
    userId: {
        type: String,
        required: true,
        trim: true
    },
    vote: {
        type: String,
        required: true,
        enum: ['up', 'down']
    }
}, {
    _id: false
});
const cardSchema = new mongoose_1.default.Schema({
    front: {
        type: String,
        default: '',
        trim: true
    },
    back: {
        type: String,
        default: '',
        trim: true
    },
    index: {
        type: Number,
        default: 0
    },
    deckId: {
        type: String,
        required: [true, 'deckId is required'],
        trim: true
    },
    createdBy: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    helpfulnessVotes: {
        type: [helpfulnessVoteSchema],
        default: []
    }
}, {
    collection: 'cards',
    versionKey: false
});
const Card = mongoose_1.default.model('Card', cardSchema);
exports.default = Card;
//# sourceMappingURL=Card.js.map