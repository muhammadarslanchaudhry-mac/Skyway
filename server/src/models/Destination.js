import mongoose from 'mongoose'

const destinationSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    airportCode: { type: String, required: true, uppercase: true, trim: true, minlength: 3, maxlength: 3 },
    image: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    fromPrice: { type: Number, required: true, min: 1 },
    tag: { type: String, required: true, trim: true },
    highlights: { type: [String], default: [] },
    bestSeason: { type: String, default: 'Year-round', trim: true },
    featured: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export const Destination = mongoose.model('Destination', destinationSchema)
