import { Review } from '../models/Review.js'
import { Flight } from '../models/Flight.js'
import { AppError } from '../utils/AppError.js'

async function recalculateFlightRating(flightId) {
  const stats = await Review.aggregate([
    { $match: { flight: flightId } },
    {
      $group: {
        _id: '$flight',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ])

  const averageRating = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0
  const reviewCount = stats[0] ? stats[0].count : 0

  await Flight.findByIdAndUpdate(flightId, { averageRating, reviewCount })
}

export async function listFlightReviews(req, res, next) {
  try {
    const reviews = await Review.find({ flight: req.params.flightId })
      .populate('user', 'firstName lastName')
      .sort({ createdAt: -1 })

    res.json({ ok: true, count: reviews.length, reviews })
  } catch (error) {
    next(error)
  }
}

export async function createReview(req, res, next) {
  try {
    const flight = await Flight.findById(req.params.flightId)
    if (!flight) {
      throw new AppError('Flight not found.', 404)
    }

    const review = await Review.create({
      flight: flight._id,
      user: req.user._id,
      ...req.body,
    })

    await recalculateFlightRating(flight._id)
    await review.populate('user', 'firstName lastName')

    res.status(201).json({ ok: true, review })
  } catch (error) {
    next(error)
  }
}

export async function updateReview(req, res, next) {
  try {
    const review = await Review.findById(req.params.id)
    if (!review) {
      throw new AppError('Review not found.', 404)
    }

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('You can only edit your own reviews.', 403)
    }

    Object.assign(review, req.body)
    await review.save()
    await recalculateFlightRating(review.flight)
    await review.populate('user', 'firstName lastName')

    res.json({ ok: true, review })
  } catch (error) {
    next(error)
  }
}

export async function deleteReview(req, res, next) {
  try {
    const review = await Review.findById(req.params.id)
    if (!review) {
      throw new AppError('Review not found.', 404)
    }

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('You can only delete your own reviews.', 403)
    }

    const flightId = review.flight
    await review.deleteOne()
    await recalculateFlightRating(flightId)

    res.json({ ok: true, deletedId: review._id.toString() })
  } catch (error) {
    next(error)
  }
}
