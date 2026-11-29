
import mongoose from 'mongoose';

const cardSchema = new mongoose.Schema(
  {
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
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    collection: 'cards',
    versionKey: false
  }
);

const Card = mongoose.model('Card', cardSchema);
export default Card;
