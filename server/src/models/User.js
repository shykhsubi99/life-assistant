import mongoose from 'mongoose'

const preferencesSchema = new mongoose.Schema(
  {
    focusMinutes: { type: Number, min: 1, max: 120, default: 25 },
    breakMinutes: { type: Number, min: 1, max: 120, default: 5 },
    longBreakMinutes: { type: Number, min: 1, max: 120, default: 15 },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
  },
  { _id: false }
)

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters.'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      minlength: 60,
      maxlength: 60,
    },
    timeZone: {
      type: String,
      trim: true,
      default: 'UTC',
    },
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, result) {
        delete result.passwordHash
        delete result.__v
        return result
      },
    },
    toObject: {
      transform(_document, result) {
        delete result.passwordHash
        delete result.__v
        return result
      },
    },
  }
)

const User = mongoose.models.User || mongoose.model('User', userSchema)

export default User
