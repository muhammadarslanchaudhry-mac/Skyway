import mongoose from 'mongoose'

const supportMessageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    senderId: {
      type: String,
      default: 'guest',
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    senderRole: {
      type: String,
      enum: ['customer', 'admin', 'guest'],
      default: 'guest',
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    flightNumber: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
  },
  { timestamps: true },
)

export const SupportMessage = mongoose.model('SupportMessage', supportMessageSchema)
