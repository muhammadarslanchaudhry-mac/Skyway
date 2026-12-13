import mongoose from 'mongoose'

const passengerSubSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['adult', 'child', 'infant'],
      default: 'adult',
    },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    dateOfBirth: { type: String, default: '' },
    passportNumber: { type: String, default: '', uppercase: true, trim: true },
    nationality: { type: String, default: '', trim: true },
    seatNumber: { type: String, default: '', uppercase: true, trim: true },
    mealPreference: {
      type: String,
      enum: ['Standard', 'Halal', 'Vegetarian', 'Vegan', 'Gluten-Free'],
      default: 'Standard',
    },
  },
  { _id: false },
)

const bookingSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    flight: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Flight',
      required: true,
      index: true,
    },
    tripType: {
      type: String,
      enum: ['oneway', 'round'],
      default: 'round',
    },
    departDate: { type: String, required: true },
    returnDate: { type: String, default: '' },
    cabin: {
      type: String,
      enum: ['economy', 'premium', 'business', 'first'],
      default: 'economy',
    },
    passengers: {
      type: [passengerSubSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 9,
        message: 'A booking must include between 1 and 9 passengers',
      },
    },
    seats: {
      type: [String],
      default: [],
    },
    contact: {
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, required: true, trim: true },
      emergencyName: { type: String, default: '', trim: true },
      emergencyPhone: { type: String, default: '', trim: true },
    },
    pricing: {
      baseFare: { type: Number, required: true, min: 0 },
      taxes: { type: Number, required: true, min: 0 },
      seatFees: { type: Number, default: 0, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      total: { type: Number, required: true, min: 0 },
    },
    promoCode: { type: String, default: '', uppercase: true, trim: true },
    paymentSummary: {
      method: { type: String, default: 'Card' },
      last4: { type: String, default: '4242' },
      cardholderName: { type: String, default: '' },
      paidAt: { type: Date, default: Date.now },
    },
    specialRequests: { type: String, default: '', maxlength: 500, trim: true },
    status: {
      type: String,
      enum: ['Confirmed', 'Checked-In', 'Cancelled'],
      default: 'Confirmed',
    },
  },
  { timestamps: true },
)

export const Booking = mongoose.model('Booking', bookingSchema)
