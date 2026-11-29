import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema(
  {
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
  },
  {
    _id: false
  }
);

const deckSchema = new mongoose.Schema(
  {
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
  },
  {
    collection: 'decks',
    versionKey: false
  }
);

const Deck = mongoose.model('Deck', deckSchema);

export default Deck;