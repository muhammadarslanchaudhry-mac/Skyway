import { Server } from 'socket.io'
import { SupportMessage } from '../models/SupportMessage.js'

const HOLD_TTL_MS = 10 * 60 * 1000 // 10 minutes

/**
 * Manages real-time Socket.IO communication across connected SKYWAY clients:
 * - Live seat holds & availability synchronisation per flight
 * - Real-time flight schedule / status / gate broadcasts
 * - Customer <-> Staff live support chat backed by MongoDB
 * - Live connected client count
 */
export function createSocketManager(httpServer, { corsOrigin = '*' } = {}) {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    },
  })

  // Map<flightId, Map<seatId, { socketId, holderId, holderName, expiresAt }>>
  const seatHolds = new Map()

  function pruneExpiredHolds(flightId) {
    const flightMap = seatHolds.get(flightId)
    if (!flightMap) return
    const now = Date.now()
    for (const [seatId, hold] of flightMap.entries()) {
      if (hold.expiresAt <= now) {
        flightMap.delete(seatId)
      }
    }
    if (flightMap.size === 0) seatHolds.delete(flightId)
  }

  function getHeldSeats(flightId) {
    pruneExpiredHolds(flightId)
    const flightMap = seatHolds.get(flightId)
    if (!flightMap) return []
    return Array.from(flightMap.entries()).map(([seatId, hold]) => ({
      seatId,
      socketId: hold.socketId,
      holderId: hold.holderId,
      holderName: hold.holderName,
      expiresAt: hold.expiresAt,
    }))
  }

  function emitHeldSeats(flightId) {
    io.to(`flight:${flightId}`).emit('seats:holds', {
      flightId,
      heldSeats: getHeldSeats(flightId),
    })
  }

  function releaseSeatsForFlight(flightId, seatIds = []) {
    const flightMap = seatHolds.get(flightId)
    if (!flightMap) return
    let changed = false
    for (const seatId of seatIds) {
      if (flightMap.delete(seatId.toUpperCase())) changed = true
    }
    if (flightMap.size === 0) seatHolds.delete(flightId)
    if (changed) emitHeldSeats(flightId)
  }

  function releaseAllHoldsForSocket(socketId) {
    for (const [flightId, flightMap] of seatHolds.entries()) {
      let changed = false
      for (const [seatId, hold] of flightMap.entries()) {
        if (hold.socketId === socketId) {
          flightMap.delete(seatId)
          changed = true
        }
      }
      if (flightMap.size === 0) seatHolds.delete(flightId)
      if (changed) emitHeldSeats(flightId)
    }
  }

  function emitPresence() {
    io.emit('system:presence', {
      connectedClients: io.engine.clientsCount,
      timestamp: new Date().toISOString(),
    })
  }

  io.on('connection', (socket) => {
    emitPresence()

    // Subscribe to a specific flight's real-time seat map & status updates
    socket.on('flight:join', ({ flightId } = {}) => {
      if (!flightId) return
      socket.join(`flight:${flightId}`)
      socket.emit('seats:holds', {
        flightId,
        heldSeats: getHeldSeats(flightId),
      })
    })

    socket.on('flight:leave', ({ flightId } = {}) => {
      if (!flightId) return
      socket.leave(`flight:${flightId}`)
    })

    // Hold a seat temporarily so other clients viewing the same flight see it locked
    socket.on('seat:hold', ({ flightId, seatId, holderId, holderName } = {}, ack) => {
      if (!flightId || !seatId) {
        if (typeof ack === 'function') ack({ ok: false, error: 'Missing flightId or seatId' })
        return
      }
      const normalizedSeat = String(seatId).trim().toUpperCase()
      pruneExpiredHolds(flightId)
      if (!seatHolds.has(flightId)) seatHolds.set(flightId, new Map())
      const flightMap = seatHolds.get(flightId)

      const existing = flightMap.get(normalizedSeat)
      if (existing && existing.socketId !== socket.id) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: `Seat ${normalizedSeat} is currently held by another traveller.` })
        }
        return
      }

      flightMap.set(normalizedSeat, {
        socketId: socket.id,
        holderId: holderId ?? socket.id,
        holderName: holderName ?? 'Another traveller',
        expiresAt: Date.now() + HOLD_TTL_MS,
      })

      emitHeldSeats(flightId)
      if (typeof ack === 'function') ack({ ok: true, seatId: normalizedSeat })
    })

    socket.on('seat:release', ({ flightId, seatId } = {}) => {
      if (!flightId || !seatId) return
      const normalizedSeat = String(seatId).trim().toUpperCase()
      const flightMap = seatHolds.get(flightId)
      if (!flightMap) return
      const existing = flightMap.get(normalizedSeat)
      if (existing && existing.socketId === socket.id) {
        flightMap.delete(normalizedSeat)
        if (flightMap.size === 0) seatHolds.delete(flightId)
        emitHeldSeats(flightId)
      }
    })

    // Live customer <-> staff support chat
    socket.on('support:join', ({ roomId = 'general', role = 'customer' } = {}) => {
      socket.join(`support:${roomId}`)
      if (role === 'admin') {
        socket.join('support:staff')
      }
    })

    socket.on('support:message', async (payload = {}, ack) => {
      try {
        const roomId = String(payload.roomId ?? 'general').trim() || 'general'
        const text = String(payload.text ?? '').trim()
        if (!text) {
          if (typeof ack === 'function') ack({ ok: false, error: 'Message text cannot be empty' })
          return
        }

        const saved = await SupportMessage.create({
          roomId,
          senderId: String(payload.senderId ?? socket.id),
          senderName: String(payload.senderName ?? 'Traveller').slice(0, 80),
          senderRole: ['customer', 'admin', 'guest'].includes(payload.senderRole)
            ? payload.senderRole
            : 'guest',
          text: text.slice(0, 1000),
          flightNumber: String(payload.flightNumber ?? '').toUpperCase().slice(0, 12),
        })

        const messageObj = {
          id: saved._id.toString(),
          roomId: saved.roomId,
          senderId: saved.senderId,
          senderName: saved.senderName,
          senderRole: saved.senderRole,
          text: saved.text,
          flightNumber: saved.flightNumber,
          createdAt: saved.createdAt,
        }

        io.to(`support:${roomId}`).to('support:staff').emit('support:message', messageObj)
        if (typeof ack === 'function') ack({ ok: true, message: messageObj })
      } catch (error) {
        if (typeof ack === 'function') ack({ ok: false, error: error.message })
      }
    })

    socket.on('disconnect', () => {
      releaseAllHoldsForSocket(socket.id)
      emitPresence()
    })
  })

  return {
    io,
    getHeldSeats,
    releaseSeatsForFlight,
    broadcastFlightUpdated(flight, reason = 'updated') {
      const data = typeof flight.toObject === 'function' ? flight.toObject() : flight
      io.emit('flight:updated', { flight: data, reason, timestamp: new Date().toISOString() })
      if (data._id) {
        io.to(`flight:${data._id.toString()}`).emit('seats:booked', {
          flightId: data._id.toString(),
          bookedSeats: data.bookedSeats ?? [],
          availableSeats: data.availableSeats,
        })
      }
    },
    broadcastFlightCreated(flight) {
      const data = typeof flight.toObject === 'function' ? flight.toObject() : flight
      io.emit('flight:created', { flight: data, timestamp: new Date().toISOString() })
    },
    broadcastFlightDeleted(flightId) {
      io.emit('flight:deleted', { flightId: String(flightId), timestamp: new Date().toISOString() })
    },
    broadcastBookingEvent(eventName, payload) {
      io.emit(eventName, { ...payload, timestamp: new Date().toISOString() })
    },
  }
}
