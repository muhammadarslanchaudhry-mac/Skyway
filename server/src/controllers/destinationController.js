import { Destination } from '../models/Destination.js'
import { Flight } from '../models/Flight.js'
import { AppError } from '../utils/AppError.js'

export async function listDestinations(req, res, next) {
  try {
    const { tag, featured, q } = req.query
    const filter = {}

    if (tag && tag !== 'All') filter.tag = tag
    if (featured === 'true') filter.featured = true
    if (q) {
      const regex = new RegExp(String(q).trim(), 'i')
      filter.$or = [
        { city: regex },
        { country: regex },
        { airportCode: regex },
        { description: regex },
      ]
    }

    const destinations = await Destination.find(filter).sort({ fromPrice: 1 })
    const flightCounts = await Flight.aggregate([
      { $group: { _id: '$destination.code', count: { $sum: 1 }, minEconomy: { $min: '$fares.economy' } } },
    ])
    const countMap = new Map(flightCounts.map((item) => [item._id, item]))

    const enriched = destinations.map((dest) => {
      const stats = countMap.get(dest.airportCode)
      return {
        ...dest.toObject(),
        flightCount: stats?.count ?? 0,
        lowestLiveFare: stats?.minEconomy ?? dest.fromPrice,
      }
    })

    res.json({ ok: true, count: enriched.length, destinations: enriched })
  } catch (error) {
    next(error)
  }
}

export async function getDestination(req, res, next) {
  try {
    const idOrSlug = req.params.id
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSlug)
    const destination = await Destination.findOne(
      isObjectId ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() },
    )

    if (!destination) {
      throw new AppError('Destination not found.', 404)
    }

    res.json({ ok: true, destination })
  } catch (error) {
    next(error)
  }
}

export async function createDestination(req, res, next) {
  try {
    const destination = await Destination.create({
      ...req.body,
      airportCode: req.body.airportCode.toUpperCase(),
      slug: req.body.slug.toLowerCase(),
    })

    res.status(201).json({ ok: true, destination })
  } catch (error) {
    next(error)
  }
}

export async function updateDestination(req, res, next) {
  try {
    const destination = await Destination.findByIdAndUpdate(
      req.params.id,
      {
        ...req.body,
        ...(req.body.airportCode ? { airportCode: req.body.airportCode.toUpperCase() } : {}),
      },
      { new: true, runValidators: true },
    )

    if (!destination) {
      throw new AppError('Destination not found.', 404)
    }

    res.json({ ok: true, destination })
  } catch (error) {
    next(error)
  }
}

export async function deleteDestination(req, res, next) {
  try {
    const destination = await Destination.findByIdAndDelete(req.params.id)
    if (!destination) {
      throw new AppError('Destination not found.', 404)
    }

    res.json({ ok: true, deletedId: destination._id.toString() })
  } catch (error) {
    next(error)
  }
}
