import mongoose from 'mongoose'

const airportSubSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true, minlength: 3, maxlength: 3 },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    airportName: { type: String, required: true, trim: true },
  },
  { _id: false },
)

const flightSchema = new mongoose.Schema(
  {
    flightNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    airline: { type: String, required: true, trim: true },
    airlineCode: { type: String, required: true, uppercase: true, trim: true },
    aircraft: { type: String, default: 'Boeing 787-9 Dreamliner', trim: true },
    origin: { type: airportSubSchema, required: true },
    destination: { type: airportSubSchema, required: true },
    departureTime: { type: String, required: true, trim: true }, // HH:MM (24h local)
    arrivalTime: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, required: true, min: 30 },
    stops: { type: Number, default: 0, min: 0, max: 3 },
    stopoverCity: { type: String, default: '', trim: true },
    gate: { type: String, default: 'A12', uppercase: true, trim: true },
    terminal: { type: String, default: 'T1', uppercase: true, trim: true },
    status: {
      type: String,
      enum: ['On Time', 'Boarding', 'Delayed', 'Cancelled'],
      default: 'On Time',
    },
    fares: {
      economy: { type: Number, required: true, min: 1 },
      premium: { type: Number, required: true, min: 1 },
      business: { type: Number, required: true, min: 1 },
      first: { type: Number, required: true, min: 1 },
    },
    baggage: {
      cabin: { type: String, default: '7 kg carry-on' },
      checked: { type: String, default: '30 kg checked' },
    },
    refundable: { type: Boolean, default: true },
    changeFee: { type: Number, default: 45, min: 0 },
    seatRows: { type: Number, default: 12, min: 4, max: 40 },
    seatCols: {
      type: [String],
      default: ['A', 'B', 'C', 'D', 'E', 'F'],
    },
    bookedSeats: {
      type: [String],
      default: [],
    },
    totalSeats: { type: Number, default: 72, min: 1 },
    availableSeats: { type: Number, default: 72, min: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
)

flightSchema.pre('save', function syncSeatCounts(next) {
  const computedTotal = this.seatRows * this.seatCols.length
  this.totalSeats = computedTotal
  this.availableSeats = Math.max(0, computedTotal - this.bookedSeats.length)
  next()
})

export const Flight = mongoose.model('Flight', flightSchema)
