
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, default: '', trim: true },
    lastName: { type: String, default: '', trim: true },
    login: {
      type: String,
      required: [true, 'Login username is required'],
      unique: true,
      trim: true
    },
    password: { type: String, required: [true, 'Password is required'] },
    email: { type: String, default: '', trim: true },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    isDisabled: {
      type: Boolean,
      default: false
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    verificationToken: {
      type: String,
      default: null
    },
    verificationTokenExpires: {
      type: Date,
      default: null
    },
    resetPasswordToken: {
      type: String,
      default: null
    },
    resetPasswordTokenExpires: {
      type: Date,
      default: null
    },
    classes: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class'
    }]
  },
  { collection: 'users', versionKey: false }
);

const User = mongoose.model('User', userSchema);

export default User;
