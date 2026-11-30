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
const Deck_1 = __importDefault(require("../models/Deck"));
const Class_1 = __importDefault(require("../models/Class"));
const Card_1 = __importDefault(require("../models/Card"));
const User_1 = __importDefault(require("../models/User"));
const router = (0, express_1.Router)();
function getRatingStats(deck, userId) {
    var _a;
    const ratings = deck.ratings || [];
    const average = ratings.length > 0
        ? ratings.reduce((total, rating) => total + rating.difficulty, 0) / ratings.length
        : 0;
    const userRating = userId
        ? ((_a = ratings.find((rating) => rating.userId === userId)) === null || _a === void 0 ? void 0 : _a.difficulty) || null
        : null;
    return {
        averageDifficulty: Number(average.toFixed(1)),
        ratingCount: ratings.length,
        userDifficulty: userRating
    };
}
function getHelpfulnessStats(card, userId) {
    var _a;
    const votes = card.helpfulnessVotes || [];
    const upvotes = votes.filter((vote) => vote.vote === 'up').length;
    const downvotes = votes.filter((vote) => vote.vote === 'down').length;
    const totalVotes = upvotes + downvotes;
    const userVote = userId
        ? ((_a = votes.find((vote) => vote.userId === userId)) === null || _a === void 0 ? void 0 : _a.vote) || null
        : null;
    return {
        upvotes,
        downvotes,
        totalVotes,
        helpfulnessPercentage: totalVotes > 0 ? Math.round((upvotes / totalVotes) * 100) : null,
        userVote
    };
}
// Create a deck.
router.post('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { deckName, description, userId, classId } = req.body;
        if (!(deckName === null || deckName === void 0 ? void 0 : deckName.trim()) || !userId) {
            res.status(400).json({
                error: 'Deck name and user ID are required'
            });
            return;
        }
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid user ID' });
            return;
        }
        const user = yield User_1.default.findById(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        if (classId) {
            if (!mongoose_1.default.Types.ObjectId.isValid(classId)) {
                res.status(400).json({ error: 'Invalid class ID' });
                return;
            }
            const classroom = yield Class_1.default.findById(classId);
            if (!classroom) {
                res.status(404).json({ error: 'Class not found' });
                return;
            }
            const isMember = classroom.owner.toString() === userId ||
                classroom.members.some((member) => member.toString() === userId) ||
                classroom.instructors.some((instructor) => instructor.toString() === userId);
            if (!isMember) {
                res.status(403).json({
                    error: 'You must be a member of this class to add decks'
                });
                return;
            }
            const deck = yield Deck_1.default.create({
                deckName: deckName.trim(),
                description: (description === null || description === void 0 ? void 0 : description.trim()) || '',
                userId,
                numCards: 0
            });
            yield Class_1.default.findByIdAndUpdate(classId, {
                $addToSet: { decks: deck._id }
            });
            res.status(201).json({
                message: 'Deck created successfully',
                deck
            });
            return;
        }
        const deck = yield Deck_1.default.create({
            deckName: deckName.trim(),
            description: (description === null || description === void 0 ? void 0 : description.trim()) || '',
            userId,
            numCards: 0
        });
        res.status(201).json({
            message: 'Deck created successfully',
            deck
        });
    }
    catch (error) {
        console.error('Error creating deck:', error);
        res.status(500).json({ error: 'Unable to create deck' });
    }
}));
// Get all decks created by a user.
router.get('/user/:userId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid user ID' });
            return;
        }
        const decks = yield Deck_1.default.find({ userId });
        res.status(200).json({ decks });
    }
    catch (error) {
        console.error('Error retrieving decks:', error);
        res.status(500).json({ error: 'Unable to retrieve decks' });
    }
}));
// Add a flashcard to a deck.
router.post('/:deckId/cards', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { deckId } = req.params;
        const { front, back, userId } = req.body;
        if (!mongoose_1.default.Types.ObjectId.isValid(deckId)) {
            res.status(400).json({ error: 'Invalid deck ID' });
            return;
        }
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Valid user ID is required' });
            return;
        }
        if (!(front === null || front === void 0 ? void 0 : front.trim()) || !(back === null || back === void 0 ? void 0 : back.trim())) {
            res.status(400).json({
                error: 'Both the front and back of the card are required'
            });
            return;
        }
        const user = yield User_1.default.findById(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const deck = yield Deck_1.default.findById(deckId);
        if (!deck) {
            res.status(404).json({ error: 'Deck not found' });
            return;
        }
        const cardCount = yield Card_1.default.countDocuments({ deckId });
        const card = yield Card_1.default.create({
            front: front.trim(),
            back: back.trim(),
            deckId,
            index: cardCount,
            createdBy: user._id
        });
        yield card.populate('createdBy', 'firstName lastName login');
        const updatedDeck = yield Deck_1.default.findByIdAndUpdate(deckId, { $inc: { numCards: 1 } }, { new: true });
        res.status(201).json({
            message: 'Flashcard created successfully',
            card,
            deck: updatedDeck
        });
    }
    catch (error) {
        console.error('Error creating flashcard:', error);
        res.status(500).json({ error: 'Unable to create flashcard' });
    }
}));
// Delete a flashcard if the requester created it or owns the deck.
router.delete('/:deckId/cards/:cardId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { deckId, cardId } = req.params;
        const { userId } = req.body;
        if (!mongoose_1.default.Types.ObjectId.isValid(deckId) ||
            !mongoose_1.default.Types.ObjectId.isValid(cardId) ||
            !mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid deck, card, or user ID' });
            return;
        }
        const deck = yield Deck_1.default.findById(deckId);
        if (!deck) {
            res.status(404).json({ error: 'Deck not found' });
            return;
        }
        const card = yield Card_1.default.findOne({ _id: cardId, deckId });
        if (!card) {
            res.status(404).json({ error: 'Card not found' });
            return;
        }
        const isDeckOwner = deck.userId.toString() === userId;
        const isCardCreator = ((_a = card.createdBy) === null || _a === void 0 ? void 0 : _a.toString()) === userId;
        if (!isDeckOwner && !isCardCreator) {
            res.status(403).json({
                error: 'Only the card creator or deck owner can delete this card'
            });
            return;
        }
        yield Card_1.default.findByIdAndDelete(cardId);
        const remainingCards = yield Card_1.default.find({ deckId }).sort({ index: 1 });
        yield Promise.all(remainingCards.map((remainingCard, index) => {
            remainingCard.index = index;
            return remainingCard.save();
        }));
        const updatedDeck = yield Deck_1.default.findByIdAndUpdate(deckId, { numCards: remainingCards.length }, { new: true });
        res.status(200).json({
            message: 'Flashcard deleted successfully',
            deck: updatedDeck
        });
    }
    catch (error) {
        console.error('Error deleting flashcard:', error);
        res.status(500).json({ error: 'Unable to delete flashcard' });
    }
}));
// Submit, change, or remove a card helpfulness vote.
router.post('/:deckId/cards/:cardId/helpfulness', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { deckId, cardId } = req.params;
        const { userId, vote } = req.body;
        if (!mongoose_1.default.Types.ObjectId.isValid(deckId) ||
            !mongoose_1.default.Types.ObjectId.isValid(cardId) ||
            !mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid deck, card, or user ID' });
            return;
        }
        if (vote !== 'up' && vote !== 'down') {
            res.status(400).json({
                error: 'Vote must be either up or down'
            });
            return;
        }
        const user = yield User_1.default.findById(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const card = yield Card_1.default.findOne({ _id: cardId, deckId });
        if (!card) {
            res.status(404).json({ error: 'Card not found' });
            return;
        }
        const existingVote = card.helpfulnessVotes.find((item) => item.userId === userId);
        if (existingVote) {
            if (existingVote.vote === vote) {
                card.helpfulnessVotes = card.helpfulnessVotes.filter((item) => item.userId !== userId);
            }
            else {
                existingVote.vote = vote;
            }
        }
        else {
            card.helpfulnessVotes.push({ userId, vote });
        }
        yield card.save();
        res.status(200).json({
            message: 'Helpfulness vote saved successfully',
            helpfulnessStats: getHelpfulnessStats(card, userId)
        });
    }
    catch (error) {
        console.error('Error saving helpfulness vote:', error);
        res.status(500).json({ error: 'Unable to save helpfulness vote' });
    }
}));
// Submit or update a user's difficulty rating.
router.post('/:deckId/ratings', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { deckId } = req.params;
        const { userId, difficulty } = req.body;
        if (!mongoose_1.default.Types.ObjectId.isValid(deckId)) {
            res.status(400).json({ error: 'Invalid deck ID' });
            return;
        }
        if (!mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid user ID' });
            return;
        }
        if (!Number.isInteger(difficulty) ||
            difficulty < 1 ||
            difficulty > 5) {
            res.status(400).json({
                error: 'Difficulty must be a number between 1 and 5'
            });
            return;
        }
        const user = yield User_1.default.findById(userId);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const deck = yield Deck_1.default.findById(deckId);
        if (!deck) {
            res.status(404).json({ error: 'Deck not found' });
            return;
        }
        const existingRating = deck.ratings.find((rating) => rating.userId === userId);
        if (existingRating) {
            existingRating.difficulty = difficulty;
        }
        else {
            deck.ratings.push({ userId, difficulty });
        }
        yield deck.save();
        res.status(200).json({
            message: 'Difficulty rating saved successfully',
            ratingStats: getRatingStats(deck, userId)
        });
    }
    catch (error) {
        console.error('Error saving difficulty rating:', error);
        res.status(500).json({ error: 'Unable to save difficulty rating' });
    }
}));
// Get one deck and its flashcards.
router.get('/:deckId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { deckId } = req.params;
        const userId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
        if (!mongoose_1.default.Types.ObjectId.isValid(deckId)) {
            res.status(400).json({ error: 'Invalid deck ID' });
            return;
        }
        if (userId && !mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid user ID' });
            return;
        }
        const deck = yield Deck_1.default.findById(deckId);
        if (!deck) {
            res.status(404).json({ error: 'Deck not found' });
            return;
        }
        const cards = yield Card_1.default.find({ deckId })
            .populate('createdBy', 'firstName lastName login')
            .sort({ index: 1 });
        const cardsWithStats = cards.map((card) => (Object.assign(Object.assign({}, card.toObject()), { helpfulnessStats: getHelpfulnessStats(card, userId) })));
        res.status(200).json({
            deck,
            cards: cardsWithStats,
            ratingStats: getRatingStats(deck, userId)
        });
    }
    catch (error) {
        console.error('Error retrieving deck:', error);
        res.status(500).json({ error: 'Unable to retrieve deck' });
    }
}));
// Delete a deck if the requester owns the deck or its class.
router.delete('/:deckId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { deckId } = req.params;
        const { userId } = req.body;
        if (!mongoose_1.default.Types.ObjectId.isValid(deckId) ||
            !mongoose_1.default.Types.ObjectId.isValid(userId)) {
            res.status(400).json({ error: 'Invalid deck or user ID' });
            return;
        }
        const deck = yield Deck_1.default.findById(deckId);
        if (!deck) {
            res.status(404).json({ error: 'Deck not found' });
            return;
        }
        const isDeckOwner = deck.userId.toString() === userId;
        const associatedClasses = yield Class_1.default.find({ decks: deckId });
        const isClassOwner = associatedClasses.some((classroom) => classroom.owner.toString() === userId);
        if (!isDeckOwner && !isClassOwner) {
            res.status(403).json({
                error: 'Only the deck creator or class owner can delete this deck'
            });
            return;
        }
        yield Card_1.default.deleteMany({ deckId });
        yield Class_1.default.updateMany({ decks: deckId }, { $pull: { decks: deckId } });
        yield Deck_1.default.findByIdAndDelete(deckId);
        res.status(200).json({
            message: 'Deck and its cards deleted successfully'
        });
    }
    catch (error) {
        console.error('Error deleting deck:', error);
        res.status(500).json({ error: 'Unable to delete deck' });
    }
}));
exports.default = router;
//# sourceMappingURL=decks.js.map