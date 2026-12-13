import { Booking } from '../models/Booking.js'
import { Flight } from '../models/Flight.js'
import { generatePnr } from '../utils/pnr.js'
import { calculateBookingPrice } from '../utils/pricing.js'
import { isValidSeat } from '../utils/seats.js'
import { AppError } from '../utils/AppError.js'

async function generateUniquePnr() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generatePnr(6)
    const exists = await Booking.exists({ reference: candidate })
    if (!exists) return candidate
  }
  return generatePnr(8)
}

export async function createBooking(req, res, next) {
  try {
    const {
      flightId,
      tripType,
      departDate,
      returnDate,
      cabin,
      passengers,
      seats = [],
      contact,
      promoCode,
      specialRequests,
      paymentSummary,
    } = req.body

    const flight = await Flight.findById(flightId)
    if (!flight) {
      throw new AppError('Selected flight does not exist.', 404)
    }
    if (flight.status === 'Cancelled') {
      throw new AppError('Cannot book a cancelled flight.', 400)
    }

    // Collect seats from either top-level `seats` or individual passenger `seatNumber`
    const normalizedSeats = Array.from(
      new Set(
        [
          ...seats,
          ...passengers.map((p) => p.seatNumber).filter(Boolean),
        ].map((s) => s.trim().toUpperCase()),
      ),
    )

    for (const seat of normalizedSeats) {
      if (!isValidSeat(seat, flight.seatRows, flight.seatCols)) {
        throw new AppError(`Invalid seat number: ${seat}`, 400)
      }
      if (flight.bookedSeats.includes(seat)) {
        throw new AppError(`Seat ${seat} has already been booked. Please select another seat.`, 409)
      }
    }

    const seatedPassengers = passengers.filter((p) => p.type !== 'infant').length
    if (flight.availableSeats < Math.max(1, seatedPassengers)) {
      throw new AppError('Not enough seats remaining on this flight.', 409)
    }

    // Pair seats with passengers if top-level seats were provided
    const enrichedPassengers = passengers.map((passenger, idx) => ({
      ...passenger,
      seatNumber: (passenger.seatNumber || normalizedSeats[idx] || '').toUpperCase(),
    }))

    const unitFare = flight.fares[cabin] ?? flight.fares.economy
    const pricing = calculateBookingPrice({
      unitFare,
      tripType,
      passengers: enrichedPassengers,
      seats: normalizedSeats,
      promoCode,
    })

    // Reserve seats atomically on the flight document
    if (normalizedSeats.length > 0) {
      flight.bookedSeats.push(...normalizedSeats)
    }
    await flight.save()

    const reference = await generateUniquePnr()
    const booking = await Booking.create({
      reference,
      user: req.user._id,
      flight: flight._id,
      tripType,
      departDate,
      returnDate: tripType === 'round' ? returnDate : '',
      cabin,
      passengers: enrichedPassengers,
      seats: normalizedSeats,
      contact,
      pricing: {
        baseFare: pricing.baseFare,
        taxes: pricing.taxes,
        seatFees: pricing.seatFees,
        discount: pricing.discount,
        total: pricing.total,
      },
      promoCode: pricing.appliedPromo ?? '',
      specialRequests,
      paymentSummary: {
        method: paymentSummary?.method ?? 'Card',
        last4: paymentSummary?.last4 ?? '4242',
        cardholderName: paymentSummary?.cardholderName ?? `${req.user.firstName} ${req.user.lastName}`,
        paidAt: new Date(),
      },
      status: 'Confirmed',
    })

    await booking.populate('flight')

    const socketManager = req.app.get('socketManager')
    socketManager?.releaseSeatsForFlight(flight._id.toString(), normalizedSeats)
    socketManager?.broadcastFlightUpdated(flight, 'Seat inventory updated')
    socketManager?.broadcastBookingEvent('booking:created', {
      flightId: flight._id.toString(),
      flightNumber: flight.flightNumber,
      seatsBooked: normalizedSeats,
      availableSeats: flight.availableSeats,
    })

    res.status(201).json({
      ok: true,
      booking,
    })
  } catch (error) {
    next(error)
  }
}

export async function listBookings(req, res, next) {
  try {
    const query = req.user.role === 'admin' && req.query.all === 'true' ? {} : { user: req.user._id }
    if (req.query.status) {
      query.status = req.query.status
    }

    const bookings = await Booking.find(query)
      .populate('flight')
      .populate('user', 'firstName lastName email phone role')
      .sort({ createdAt: -1 })

    res.json({
      ok: true,
      count: bookings.length,
      bookings,
    })
  } catch (error) {
    next(error)
  }
}

export async function getBookingById(req, res, next) {
  try {
    const idOrRef = req.params.id
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrRef)
    const booking = await Booking.findOne(
      isObjectId ? { _id: idOrRef } : { reference: idOrRef.toUpperCase() },
    )
      .populate('flight')
      .populate('user', 'firstName lastName email phone role')

    if (!booking) {
      throw new AppError('Booking not found.', 404)
    }

    const ownerId = booking.user?._id?.toString() ?? booking.user?.toString()
    if (ownerId !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('You do not have permission to view this booking.', 403)
    }

    res.json({ ok: true, booking })
  } catch (error) {
    next(error)
  }
}

export async function updateBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate('flight')
    if (!booking) {
      throw new AppError('Booking not found.', 404)
    }

    const ownerId = booking.user.toString()
    if (ownerId !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('You do not have permission to modify this booking.', 403)
    }

    if (booking.status === 'Cancelled' && req.user.role !== 'admin') {
      throw new AppError('Cancelled bookings cannot be modified.', 400)
    }

    const { passengers, seats, contact, specialRequests, status } = req.body
    const flight = await Flight.findById(booking.flight._id)

    // Handle seat swap if seats were updated
    if (Array.isArray(seats) && flight) {
      const normalizedNewSeats = Array.from(new Set(seats.map((s) => s.trim().toUpperCase())))
      const oldSeats = booking.seats ?? []
      const addedSeats = normalizedNewSeats.filter((s) => !oldSeats.includes(s))

      for (const seat of addedSeats) {
        if (!isValidSeat(seat, flight.seatRows, flight.seatCols)) {
          throw new AppError(`Invalid seat number: ${seat}`, 400)
        }
        if (flight.bookedSeats.includes(seat)) {
          throw new AppError(`Seat ${seat} is already occupied.`, 409)
        }
      }

      // Remove old seats & add new seats
      flight.bookedSeats = flight.bookedSeats.filter((s) => !oldSeats.includes(s))
      flight.bookedSeats.push(...normalizedNewSeats)
      await flight.save()

      booking.seats = normalizedNewSeats
      if (!passengers) {
        booking.passengers = booking.passengers.map((p, idx) => ({
          ...p.toObject(),
          seatNumber: normalizedNewSeats[idx] ?? p.seatNumber,
        }))
      }

      const socketManager = req.app.get('socketManager')
      socketManager?.releaseSeatsForFlight(flight._id.toString(), normalizedNewSeats)
      socketManager?.broadcastFlightUpdated(flight, 'Seats updated')
    }

    if (passengers) booking.passengers = passengers
    if (contact) booking.contact = { ...booking.contact.toObject(), ...contact }
    if (specialRequests !== undefined) booking.specialRequests = specialRequests

    if (status && status !== booking.status) {
      if (status === 'Cancelled' && flight) {
        flight.bookedSeats = flight.bookedSeats.filter((s) => !booking.seats.includes(s))
        await flight.save()
        const socketManager = req.app.get('socketManager')
        socketManager?.broadcastFlightUpdated(flight, 'Booking cancelled — seats released')
      }
      booking.status = status
    }

    await booking.save()
    await booking.populate('flight')

    res.json({
      ok: true,
      booking,
    })
  } catch (error) {
    next(error)
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id)
    if (!booking) {
      throw new AppError('Booking not found.', 404)
    }

    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      throw new AppError('You do not have permission to cancel this booking.', 403)
    }

    const flight = await Flight.findById(booking.flight)
    const releasedSeats = [...(booking.seats ?? [])]

    if (flight && booking.status !== 'Cancelled' && releasedSeats.length > 0) {
      flight.bookedSeats = flight.bookedSeats.filter((s) => !releasedSeats.includes(s))
      await flight.save()

      const socketManager = req.app.get('socketManager')
      socketManager?.broadcastFlightUpdated(flight, 'Seats released after cancellation')
      socketManager?.broadcastBookingEvent('booking:cancelled', {
        flightId: flight._id.toString(),
        reference: booking.reference,
        releasedSeats,
        availableSeats: flight.availableSeats,
      })
    }

    if (req.query.permanent === 'true' && req.user.role === 'admin') {
      await booking.deleteOne()
      return res.json({ ok: true, deletedId: booking._id.toString() })
    }

    booking.status = 'Cancelled'
    await booking.save()
    await booking.populate('flight')

    return res.json({
      ok: true,
      booking,
      releasedSeats,
    })
  } catch (error) {
    return next(error)
  }
}
