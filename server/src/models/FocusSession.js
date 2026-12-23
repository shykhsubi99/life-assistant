import mongoose from 'mongoose'

const focusSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required.'],
      index: true,
    },
    mode: {
      type: String,
      enum: ['focus', 'short-break', 'long-break'],
      default: 'focus',
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      required: true,
      default: Date.now,
      validate: {
        validator(value) {
          return !this.startedAt || value >= this.startedAt
        },
        message: 'Completion time cannot be earlier than the start time.',
      },
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Session duration is required.'],
      min: [1, 'Session duration must be at least one minute.'],
      max: [120, 'Session duration cannot exceed 120 minutes.'],
      validate: {
        validator: Number.isInteger,
        message: 'Session duration must be a whole number of minutes.',
      },
    },
    sessionNumber: {
      type: Number,
      min: [1, 'Session number must be positive.'],
      validate: {
        validator: Number.isInteger,
        message: 'Session number must be a whole number.',
      },
    },
  },
  { timestamps: true }
)

focusSessionSchema.index({ user: 1, completedAt: -1 })

const FocusSession =
  mongoose.models.FocusSession || mongoose.model('FocusSession', focusSessionSchema)

export default FocusSession
