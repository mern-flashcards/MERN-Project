"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const ratingSchema = new mongoose_1.default.Schema({
    userId: {
        type: String,
        required: true,
        trim: true
    },
    difficulty: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    }
}, {
    _id: false
});
const deckSchema = new mongoose_1.default.Schema({
    deckName: {
        type: String,
        default: '',
        trim: true
    },
    description: {
        type: String,
        default: '',
        trim: true
    },
    numCards: {
        type: Number,
        default: 0
    },
    difficulty: {
        type: Number,
        default: 0
    },
    helpfulness: {
        type: Number,
        default: 0
    },
    ratings: {
        type: [ratingSchema],
        default: []
    },
    userId: {
        type: String,
        required: [true, 'userId is required'],
        trim: true
    }
}, {
    collection: 'decks',
    versionKey: false
});
const Deck = mongoose_1.default.model('Deck', deckSchema);
exports.default = Deck;
//# sourceMappingURL=Deck.js.map