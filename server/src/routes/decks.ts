
import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

import Deck from '../models/Deck';
import Class from '../models/Class';
import Card from '../models/Card';
import User from '../models/User';

const router = Router();

function getRatingStats(deck: any, userId?: string) {
  const ratings = deck.ratings || [];

  const average =
    ratings.length > 0
      ? ratings.reduce(
          (total: number, rating: any) => total + rating.difficulty,
          0
        ) / ratings.length
      : 0;

  const userRating = userId
    ? ratings.find((rating: any) => rating.userId === userId)?.difficulty || null
    : null;

  return {
    averageDifficulty: Number(average.toFixed(1)),
    ratingCount: ratings.length,
    userDifficulty: userRating
  };
}

function getHelpfulnessStats(card: any, userId?: string) {
  const votes = card.helpfulnessVotes || [];

  const upvotes = votes.filter((vote: any) => vote.vote === 'up').length;
  const downvotes = votes.filter((vote: any) => vote.vote === 'down').length;
  const totalVotes = upvotes + downvotes;

  const userVote = userId
    ? votes.find((vote: any) => vote.userId === userId)?.vote || null
    : null;

  return {
    upvotes,
    downvotes,
    totalVotes,
    helpfulnessPercentage:
      totalVotes > 0 ? Math.round((upvotes / totalVotes) * 100) : null,
    userVote
  };
}

// Create a deck.
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { deckName, description, userId, classId } = req.body;

    if (!deckName?.trim() || !userId) {
      res.status(400).json({
        error: 'Deck name and user ID are required'
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (classId) {
      if (!mongoose.Types.ObjectId.isValid(classId)) {
        res.status(400).json({ error: 'Invalid class ID' });
        return;
      }

      const classroom = await Class.findById(classId);

      if (!classroom) {
        res.status(404).json({ error: 'Class not found' });
        return;
      }

      const isMember =
        classroom.owner.toString() === userId ||
        classroom.members.some(
          (member: mongoose.Types.ObjectId) =>
            member.toString() === userId
        ) ||
        classroom.instructors.some(
          (instructor: mongoose.Types.ObjectId) =>
            instructor.toString() === userId
        );

      if (!isMember) {
        res.status(403).json({
          error: 'You must be a member of this class to add decks'
        });
        return;
      }

      const deck = await Deck.create({
        deckName: deckName.trim(),
        description: description?.trim() || '',
        userId,
        numCards: 0
      });

      await Class.findByIdAndUpdate(classId, {
        $addToSet: { decks: deck._id }
      });

      res.status(201).json({
        message: 'Deck created successfully',
        deck
      });
      return;
    }

    const deck = await Deck.create({
      deckName: deckName.trim(),
      description: description?.trim() || '',
      userId,
      numCards: 0
    });

    res.status(201).json({
      message: 'Deck created successfully',
      deck
    });
  } catch (error) {
    console.error('Error creating deck:', error);
    res.status(500).json({ error: 'Unable to create deck' });
  }
});

// Get all decks created by a user.
router.get('/user/:userId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const decks = await Deck.find({ userId });

    res.status(200).json({ decks });
  } catch (error) {
    console.error('Error retrieving decks:', error);
    res.status(500).json({ error: 'Unable to retrieve decks' });
  }
});

// Add a flashcard to a deck.
router.post('/:deckId/cards', async (req: Request, res: Response): Promise<void> => {
  try {
    const { deckId } = req.params;
    const { front, back, userId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(deckId)) {
      res.status(400).json({ error: 'Invalid deck ID' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ error: 'Valid user ID is required' });
      return;
    }

    if (!front?.trim() || !back?.trim()) {
      res.status(400).json({
        error: 'Both the front and back of the card are required'
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const deck = await Deck.findById(deckId);

    if (!deck) {
      res.status(404).json({ error: 'Deck not found' });
      return;
    }

    const cardCount = await Card.countDocuments({ deckId });

    const card = await Card.create({
      front: front.trim(),
      back: back.trim(),
      deckId,
      index: cardCount,
      createdBy: user._id
    });

    await card.populate('createdBy', 'firstName lastName login');

    const updatedDeck = await Deck.findByIdAndUpdate(
      deckId,
      { $inc: { numCards: 1 } },
      { new: true }
    );

    res.status(201).json({
      message: 'Flashcard created successfully',
      card,
      deck: updatedDeck
    });
  } catch (error) {
    console.error('Error creating flashcard:', error);
    res.status(500).json({ error: 'Unable to create flashcard' });
  }
});

// Delete a flashcard if the requester created it or owns the deck.
router.delete('/:deckId/cards/:cardId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { deckId, cardId } = req.params;
    const { userId } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(deckId) ||
      !mongoose.Types.ObjectId.isValid(cardId) ||
      !mongoose.Types.ObjectId.isValid(userId)
    ) {
      res.status(400).json({ error: 'Invalid deck, card, or user ID' });
      return;
    }

    const deck = await Deck.findById(deckId);

    if (!deck) {
      res.status(404).json({ error: 'Deck not found' });
      return;
    }

    const card = await Card.findOne({ _id: cardId, deckId });

    if (!card) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }

    const isDeckOwner = deck.userId.toString() === userId;
    const isCardCreator = card.createdBy?.toString() === userId;

    if (!isDeckOwner && !isCardCreator) {
      res.status(403).json({
        error: 'Only the card creator or deck owner can delete this card'
      });
      return;
    }

    await Card.findByIdAndDelete(cardId);

    const remainingCards = await Card.find({ deckId }).sort({ index: 1 });

    await Promise.all(
      remainingCards.map((remainingCard, index) => {
        remainingCard.index = index;
        return remainingCard.save();
      })
    );

    const updatedDeck = await Deck.findByIdAndUpdate(
      deckId,
      { numCards: remainingCards.length },
      { new: true }
    );

    res.status(200).json({
      message: 'Flashcard deleted successfully',
      deck: updatedDeck
    });
  } catch (error) {
    console.error('Error deleting flashcard:', error);
    res.status(500).json({ error: 'Unable to delete flashcard' });
  }
});

// Submit, change, or remove a card helpfulness vote.
router.post('/:deckId/cards/:cardId/helpfulness', async (req: Request, res: Response): Promise<void> => {
  try {
    const { deckId, cardId } = req.params;
    const { userId, vote } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(deckId) ||
      !mongoose.Types.ObjectId.isValid(cardId) ||
      !mongoose.Types.ObjectId.isValid(userId)
    ) {
      res.status(400).json({ error: 'Invalid deck, card, or user ID' });
      return;
    }

    if (vote !== 'up' && vote !== 'down') {
      res.status(400).json({
        error: 'Vote must be either up or down'
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const card = await Card.findOne({ _id: cardId, deckId });

    if (!card) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }

    const existingVote = card.helpfulnessVotes.find(
      (item: any) => item.userId === userId
    );

    if (existingVote) {
      if (existingVote.vote === vote) {
        card.helpfulnessVotes = card.helpfulnessVotes.filter(
          (item: any) => item.userId !== userId
        ) as any;
      } else {
        existingVote.vote = vote;
      }
    } else {
      card.helpfulnessVotes.push({ userId, vote });
    }

    await card.save();

    res.status(200).json({
      message: 'Helpfulness vote saved successfully',
      helpfulnessStats: getHelpfulnessStats(card, userId)
    });
  } catch (error) {
    console.error('Error saving helpfulness vote:', error);
    res.status(500).json({ error: 'Unable to save helpfulness vote' });
  }
});

// Submit or update a user's difficulty rating.
router.post('/:deckId/ratings', async (req: Request, res: Response): Promise<void> => {
  try {
    const { deckId } = req.params;
    const { userId, difficulty } = req.body;

    if (!mongoose.Types.ObjectId.isValid(deckId)) {
      res.status(400).json({ error: 'Invalid deck ID' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    if (
      !Number.isInteger(difficulty) ||
      difficulty < 1 ||
      difficulty > 5
    ) {
      res.status(400).json({
        error: 'Difficulty must be a number between 1 and 5'
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const deck = await Deck.findById(deckId);

    if (!deck) {
      res.status(404).json({ error: 'Deck not found' });
      return;
    }

    const existingRating = deck.ratings.find(
      (rating: any) => rating.userId === userId
    );

    if (existingRating) {
      existingRating.difficulty = difficulty;
    } else {
      deck.ratings.push({ userId, difficulty });
    }

    await deck.save();

    res.status(200).json({
      message: 'Difficulty rating saved successfully',
      ratingStats: getRatingStats(deck, userId)
    });
  } catch (error) {
    console.error('Error saving difficulty rating:', error);
    res.status(500).json({ error: 'Unable to save difficulty rating' });
  }
});

// Get one deck and its flashcards.
router.get('/:deckId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { deckId } = req.params;
    const userId =
      typeof req.query.userId === 'string' ? req.query.userId : undefined;

    if (!mongoose.Types.ObjectId.isValid(deckId)) {
      res.status(400).json({ error: 'Invalid deck ID' });
      return;
    }

    if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return;
    }

    const deck = await Deck.findById(deckId);

    if (!deck) {
      res.status(404).json({ error: 'Deck not found' });
      return;
    }

    const cards = await Card.find({ deckId })
      .populate('createdBy', 'firstName lastName login')
      .sort({ index: 1 });

    const cardsWithStats = cards.map((card: any) => ({
      ...card.toObject(),
      helpfulnessStats: getHelpfulnessStats(card, userId)
    }));

    res.status(200).json({
      deck,
      cards: cardsWithStats,
      ratingStats: getRatingStats(deck, userId)
    });
  } catch (error) {
    console.error('Error retrieving deck:', error);
    res.status(500).json({ error: 'Unable to retrieve deck' });
  }
});


// Delete a deck if the requester owns the deck or its class.
router.delete('/:deckId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { deckId } = req.params;
    const { userId } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(deckId) ||
      !mongoose.Types.ObjectId.isValid(userId)
    ) {
      res.status(400).json({ error: 'Invalid deck or user ID' });
      return;
    }

    const deck = await Deck.findById(deckId);

    if (!deck) {
      res.status(404).json({ error: 'Deck not found' });
      return;
    }

    const isDeckOwner = deck.userId.toString() === userId;

    const associatedClasses = await Class.find({ decks: deckId });
    const isClassOwner = associatedClasses.some(
      (classroom: any) => classroom.owner.toString() === userId
    );

    if (!isDeckOwner && !isClassOwner) {
      res.status(403).json({
        error: 'Only the deck creator or class owner can delete this deck'
      });
      return;
    }

    await Card.deleteMany({ deckId });

    await Class.updateMany(
      { decks: deckId },
      { $pull: { decks: deckId } }
    );

    await Deck.findByIdAndDelete(deckId);

    res.status(200).json({
      message: 'Deck and its cards deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting deck:', error);
    res.status(500).json({ error: 'Unable to delete deck' });
  }
});


export default router;