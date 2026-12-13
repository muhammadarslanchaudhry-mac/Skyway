import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    flight: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Flight',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    cabinFlown: {
      type: String,
      enum: ['economy', 'premium', 'business', 'first'],
      default: 'economy',
    },
  },
  { timestamps: true },
)

reviewSchema.index({ flight: 1, user: 1 }, { unique: true })

export const Review = mongoose.model('Review', reviewSchema)
