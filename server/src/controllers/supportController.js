import { SupportMessage } from '../models/SupportMessage.js'
import { AppError } from '../utils/AppError.js'

export async function getMessages(req, res, next) {
  try {
    const requestedRoom = req.query.roomId ? String(req.query.roomId).trim() : null
    let filter = {}

    if (req.user.role !== 'admin') {
      const userRoom = req.user.email
      if (requestedRoom && requestedRoom !== userRoom) {
        throw new AppError('You do not have permission to view this support room.', 403)
      }
      filter = { roomId: userRoom }
    } else if (requestedRoom) {
      filter = { roomId: requestedRoom }
    }

    const messages = await SupportMessage.find(filter).sort({ createdAt: 1 }).limit(100)

    res.json({
      ok: true,
      messages: messages.map((m) => ({
        id: m._id.toString(),
        roomId: m.roomId,
        senderId: m.senderId,
        senderName: m.senderName,
        senderRole: m.senderRole,
        text: m.text,
        flightNumber: m.flightNumber,
        createdAt: m.createdAt,
      })),
    })
  } catch (error) {
    next(error)
  }
}

export async function listRooms(_req, res, next) {
  try {
    const rooms = await SupportMessage.aggregate([
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$roomId',
          lastMessage: { $first: '$text' },
          lastSender: { $first: '$senderName' },
          lastAt: { $first: '$createdAt' },
          count: { $sum: 1 },
        },
      },
      { $sort: { lastAt: -1 } },
    ])

    res.json({
      ok: true,
      rooms: rooms.map((r) => ({
        roomId: r._id,
        lastMessage: r.lastMessage,
        lastSender: r.lastSender,
        lastAt: r.lastAt,
        count: r.count,
      })),
    })
  } catch (error) {
    next(error)
  }
}
