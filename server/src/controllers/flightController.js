import { Flight } from '../models/Flight.js'
import { Booking } from '../models/Booking.js'
import { Review } from '../models/Review.js'
import { buildSeatMap } from '../utils/seats.js'
import { AppError } from '../utils/AppError.js'

export async function listFlights(req, res, next) {
  try {
    const {
      from,
      to,
      airline,
      stops,
      cabin = 'economy',
      maxPrice,
      status,
      sort = 'recommended',
      q,
    } = req.query

    const filter = {}
    if (from) filter['origin.code'] = String(from).trim().toUpperCase()
    if (to) filter['destination.code'] = String(to).trim().toUpperCase()
    if (airline) filter.airline = new RegExp(String(airline).trim(), 'i')
    if (status) filter.status = String(status).trim()

    if (stops !== undefined && stops !== '' && stops !== 'any') {
      const parsedStops = Number.parseInt(stops, 10)
      if (!Number.isNaN(parsedStops)) {
        filter.stops = parsedStops >= 2 ? { $gte: 2 } : parsedStops
      }
    }

    const validCabin = ['economy', 'premium', 'business', 'first'].includes(cabin) ? cabin : 'economy'
    if (maxPrice !== undefined && maxPrice !== '') {
      const parsedMax = Number(maxPrice)
      if (!Number.isNaN(parsedMax) && parsedMax > 0) {
        filter[`fares.${validCabin}`] = { $lte: parsedMax }
      }
    }

    if (q) {
      const regex = new RegExp(String(q).trim(), 'i')
      filter.$or = [
        { flightNumber: regex },
        { airline: regex },
        { 'origin.city': regex },
        { 'origin.code': regex },
        { 'destination.city': regex },
        { 'destination.code': regex },
      ]
    }

    const sortSpec = {}
    if (sort === 'cheapest') {
      sortSpec[`fares.${validCabin}`] = 1
    } else if (sort === 'fastest') {
      sortSpec.durationMinutes = 1
    } else if (sort === 'departure') {
      sortSpec.departureTime = 1
    } else {
      // Recommended: non-stop & higher rated first, then lowest fare
      sortSpec.stops = 1
      sortSpec[`fares.${validCabin}`] = 1
    }

    const flights = await Flight.find(filter).sort(sortSpec)

    res.json({
      ok: true,
      count: flights.length,
      flights,
    })
  } catch (error) {
    next(error)
  }
}

export async function getFlightById(req, res, next) {
  try {
    const flight = await Flight.findById(req.params.id)
    if (!flight) {
      throw new AppError('Flight not found.', 404)
    }

    const seatLayout = buildSeatMap(flight.seatRows, flight.seatCols)
    const socketManager = req.app.get('socketManager')
    const heldSeats = socketManager ? socketManager.getHeldSeats(flight._id.toString()) : []

    res.json({
      ok: true,
      flight,
      seatLayout,
      heldSeats,
    })
  } catch (error) {
    next(error)
  }
}

export async function createFlight(req, res, next) {
  try {
    const data = req.body
    const flight = await Flight.create({
      ...data,
      flightNumber: data.flightNumber.toUpperCase(),
      airlineCode: data.airlineCode.toUpperCase(),
      origin: { ...data.origin, code: data.origin.code.toUpperCase() },
      destination: { ...data.destination, code: data.destination.code.toUpperCase() },
    })

    const socketManager = req.app.get('socketManager')
    socketManager?.broadcastFlightCreated(flight)

    res.status(201).json({
      ok: true,
      flight,
    })
  } catch (error) {
    next(error)
  }
}

export async function updateFlight(req, res, next) {
  try {
    const flight = await Flight.findById(req.params.id)
    if (!flight) {
      throw new AppError('Flight not found.', 404)
    }

    const updates = req.body
    const previousStatus = flight.status
    const previousGate = flight.gate

    Object.assign(flight, updates)
    if (updates.fares) {
      flight.fares = { ...flight.fares.toObject(), ...updates.fares }
    }
    if (updates.baggage) {
      flight.baggage = { ...flight.baggage.toObject(), ...updates.baggage }
    }
    if (updates.origin) {
      flight.origin = { ...flight.origin.toObject(), ...updates.origin, code: updates.origin.code.toUpperCase() }
    }
    if (updates.destination) {
      flight.destination = {
        ...flight.destination.toObject(),
        ...updates.destination,
        code: updates.destination.code.toUpperCase(),
      }
    }

    await flight.save()

    const reason =
      previousStatus !== flight.status
        ? `Status changed to ${flight.status}`
        : previousGate !== flight.gate
          ? `Gate changed to ${flight.gate}`
          : 'Flight schedule updated'

    const socketManager = req.app.get('socketManager')
    socketManager?.broadcastFlightUpdated(flight, reason)

    res.json({
      ok: true,
      flight,
    })
  } catch (error) {
    next(error)
  }
}

export async function deleteFlight(req, res, next) {
  try {
    const flight = await Flight.findById(req.params.id)
    if (!flight) {
      throw new AppError('Flight not found.', 404)
    }

    const activeBookings = await Booking.countDocuments({
      flight: flight._id,
      status: { $ne: 'Cancelled' },
    })

    if (activeBookings > 0 && req.query.force !== 'true') {
      throw new AppError(
        `Cannot delete flight with ${activeBookings} active booking(s). Cancel bookings first or mark flight Cancelled.`,
        409,
      )
    }

    await Review.deleteMany({ flight: flight._id })
    await flight.deleteOne()

    const socketManager = req.app.get('socketManager')
    socketManager?.broadcastFlightDeleted(flight._id)

    res.json({
      ok: true,
      deletedId: flight._id.toString(),
    })
  } catch (error) {
    next(error)
  }
}
