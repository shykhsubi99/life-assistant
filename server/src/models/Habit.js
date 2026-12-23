import mongoose from 'mongoose'

function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const habitCompletionSchema = new mongoose.Schema(
  {
    dateKey: {
      type: String,
      required: true,
      validate: {
        validator: isValidDateKey,
        message: 'Completion date must be a valid YYYY-MM-DD date.',
      },
    },
    completedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
)

const habitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required.'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Habit name is required.'],
      trim: true,
      maxlength: [100, 'Habit name cannot exceed 100 characters.'],
    },
    icon: {
      type: String,
      trim: true,
      maxlength: [8, 'Habit icon cannot exceed 8 characters.'],
      default: '✦',
    },
    archived: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    completionHistory: {
      type: [habitCompletionSchema],
      default: [],
      validate: {
        validator(entries) {
          const dateKeys = entries.map((entry) => entry.dateKey)
          return dateKeys.length === new Set(dateKeys).size
        },
        message: 'Completion history cannot contain duplicate dates.',
      },
    },
  },
  { timestamps: true }
)

habitSchema.index({ user: 1, archived: 1 })

const Habit = mongoose.models.Habit || mongoose.model('Habit', habitSchema)

export default Habit
