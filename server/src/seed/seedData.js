import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { Flight } from '../models/Flight.js'
import { Destination } from '../models/Destination.js'
import { Booking } from '../models/Booking.js'
import { Review } from '../models/Review.js'

const AIRPORTS = {
  LHE: { code: 'LHE', city: 'Lahore', country: 'Pakistan', airportName: 'Allama Iqbal International' },
  KHI: { code: 'KHI', city: 'Karachi', country: 'Pakistan', airportName: 'Jinnah International' },
  ISB: { code: 'ISB', city: 'Islamabad', country: 'Pakistan', airportName: 'Islamabad International' },
  DXB: { code: 'DXB', city: 'Dubai', country: 'United Arab Emirates', airportName: 'Dubai International' },
  DOH: { code: 'DOH', city: 'Doha', country: 'Qatar', airportName: 'Hamad International' },
  JED: { code: 'JED', city: 'Jeddah', country: 'Saudi Arabia', airportName: 'King Abdulaziz International' },
  IST: { code: 'IST', city: 'Istanbul', country: 'Türkiye', airportName: 'Istanbul Airport' },
  LHR: { code: 'LHR', city: 'London', country: 'United Kingdom', airportName: 'Heathrow' },
  MAN: { code: 'MAN', city: 'Manchester', country: 'United Kingdom', airportName: 'Manchester Airport' },
  CDG: { code: 'CDG', city: 'Paris', country: 'France', airportName: 'Charles de Gaulle' },
  JFK: { code: 'JFK', city: 'New York', country: 'United States', airportName: 'John F. Kennedy International' },
  KUL: { code: 'KUL', city: 'Kuala Lumpur', country: 'Malaysia', airportName: 'Kuala Lumpur International' },
  SIN: { code: 'SIN', city: 'Singapore', country: 'Singapore', airportName: 'Changi' },
}

export const SEED_DESTINATIONS = [
  {
    slug: 'dubai',
    city: 'Dubai',
    country: 'United Arab Emirates',
    airportCode: 'DXB',
    image: 'photo-1512453979798-5ea266f8880c',
    alt: 'The Burj Khalifa above the Dubai skyline and a multi-level highway interchange',
    description:
      'Desert safaris, the Burj Khalifa and some of the biggest malls in the world, all a short drive apart.',
    fromPrice: 189,
    tag: 'City break',
    highlights: ['Burj Khalifa & Downtown', 'Dubai Marina', 'Al Fahidi Historic District'],
    bestSeason: 'November to March',
    featured: true,
  },
  {
    slug: 'istanbul',
    city: 'Istanbul',
    country: 'Türkiye',
    airportCode: 'IST',
    image: 'photo-1524231757912-21f4fe3a7200',
    alt: 'Galata Tower rising above the rooftops of Istanbul with birds overhead',
    description:
      'Ferries across the Bosphorus, the Grand Bazaar and a food scene that runs from street simit to rooftop dinners.',
    fromPrice: 312,
    tag: 'Culture',
    highlights: ['Hagia Sophia & Sultanahmet', 'Bosphorus Ferry Cruise', 'Grand Bazaar'],
    bestSeason: 'April to June, September to October',
    featured: true,
  },
  {
    slug: 'london',
    city: 'London',
    country: 'United Kingdom',
    airportCode: 'LHR',
    image: 'photo-1513635269975-59663e0ac1ad',
    alt: 'Aerial view of the London skyline and the River Thames during the day',
    description: 'Free museums, West End theatre and easy rail links to the rest of the UK.',
    fromPrice: 548,
    tag: 'City break',
    highlights: ['British Museum & South Kensington', 'Thames South Bank', 'West End Theatre'],
    bestSeason: 'May to September',
    featured: true,
  },
  {
    slug: 'paris',
    city: 'Paris',
    country: 'France',
    airportCode: 'CDG',
    image: 'photo-1502602898657-3e91760cbb34',
    alt: 'The Eiffel Tower in Paris at sunset',
    description: 'The Louvre, cafés along the Seine and day trips to Versailles by train.',
    fromPrice: 562,
    tag: 'Culture',
    highlights: ['Louvre & Musée d’Orsay', 'Eiffel Tower & Champ de Mars', 'Montmartre'],
    bestSeason: 'April to June, September to October',
    featured: true,
  },
  {
    slug: 'kuala-lumpur',
    city: 'Kuala Lumpur',
    country: 'Malaysia',
    airportCode: 'KUL',
    image: 'photo-1596422846543-75c6fc197f07',
    alt: 'The Petronas Twin Towers lit up at night above a park in Kuala Lumpur',
    description: 'The Petronas Towers, the Batu Caves and hawker stalls that stay open late.',
    fromPrice: 398,
    tag: 'Food',
    highlights: ['Petronas Twin Towers', 'Batu Caves', 'Jalan Alor Night Market'],
    bestSeason: 'May to July, December to February',
    featured: true,
  },
  {
    slug: 'singapore',
    city: 'Singapore',
    country: 'Singapore',
    airportCode: 'SIN',
    image: 'photo-1525625293386-3f8f99389edd',
    alt: 'Marina Bay Sands and the Singapore waterfront at dusk',
    description: 'Gardens by the Bay, Sentosa beaches and Changi, an airport people visit for fun.',
    fromPrice: 421,
    tag: 'Family',
    highlights: ['Gardens by the Bay', 'Marina Bay Sands', 'Jewel Changi Airport'],
    bestSeason: 'February to April',
    featured: true,
  },
  {
    slug: 'doha',
    city: 'Doha',
    country: 'Qatar',
    airportCode: 'DOH',
    image: 'photo-1669300884869-e6e11c67c031',
    alt: 'Traditional dhow boats on the water near the Museum of Islamic Art in Doha',
    description: 'Souq Waqif, the Museum of Islamic Art and a long corniche for evening walks.',
    fromPrice: 176,
    tag: 'Stopover',
    highlights: ['Souq Waqif', 'Museum of Islamic Art', 'Doha Corniche'],
    bestSeason: 'November to March',
    featured: false,
  },
  {
    slug: 'new-york',
    city: 'New York',
    country: 'United States',
    airportCode: 'JFK',
    image: 'photo-1499092346589-b9b6be3e94b2',
    alt: 'The Manhattan skyline and Brooklyn Bridge over the East River',
    description: 'Central Park, Broadway and neighbourhoods you could spend a week walking.',
    fromPrice: 879,
    tag: 'City break',
    highlights: ['Central Park', 'Brooklyn Bridge', 'Metropolitan Museum of Art'],
    bestSeason: 'April to June, September to November',
    featured: false,
  },
]

export const SEED_FLIGHTS = [
  {
    flightNumber: 'SW-101',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Boeing 787-9 Dreamliner',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.DXB,
    departureTime: '08:15',
    arrivalTime: '10:45',
    durationMinutes: 210,
    stops: 0,
    gate: 'A04',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 195, premium: 295, business: 540, first: 890 },
    baggage: { cabin: '7 kg carry-on', checked: '30 kg checked' },
    refundable: true,
    changeFee: 35,
    bookedSeats: ['1A', '2C', '5A', '5B', '6D', '7F'],
  },
  {
    flightNumber: 'SW-102',
    airline: 'Emirates Partner',
    airlineCode: 'EK',
    aircraft: 'Airbus A350-900',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.DXB,
    departureTime: '15:30',
    arrivalTime: '18:05',
    durationMinutes: 215,
    stops: 0,
    gate: 'B11',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 225, premium: 340, business: 610, first: 980 },
    baggage: { cabin: '7 kg carry-on', checked: '35 kg checked' },
    refundable: true,
    changeFee: 40,
    bookedSeats: ['1B', '3A', '8C', '9D'],
  },
  {
    flightNumber: 'SW-201',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Boeing 777-300ER',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.IST,
    departureTime: '06:40',
    arrivalTime: '11:25',
    durationMinutes: 405,
    stops: 0,
    gate: 'A09',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 348, premium: 520, business: 940, first: 1480 },
    baggage: { cabin: '8 kg carry-on', checked: '30 kg checked' },
    refundable: true,
    changeFee: 45,
    bookedSeats: ['1A', '1F', '5C', '6A', '6B'],
  },
  {
    flightNumber: 'SW-204',
    airline: 'Turkish Partner',
    airlineCode: 'TK',
    aircraft: 'Airbus A330-300',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.IST,
    departureTime: '22:15',
    arrivalTime: '05:45',
    durationMinutes: 510,
    stops: 1,
    stopoverCity: 'Doha',
    gate: 'C02',
    terminal: 'T2',
    status: 'On Time',
    fares: { economy: 312, premium: 470, business: 860, first: 1350 },
    baggage: { cabin: '8 kg carry-on', checked: '30 kg checked' },
    refundable: false,
    changeFee: 65,
    bookedSeats: ['2A', '4D', '7A', '7B'],
  },
  {
    flightNumber: 'SW-301',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Airbus A321neo',
    origin: AIRPORTS.KHI,
    destination: AIRPORTS.DXB,
    departureTime: '09:20',
    arrivalTime: '10:40',
    durationMinutes: 140,
    stops: 0,
    gate: 'D05',
    terminal: 'T1',
    status: 'Boarding',
    fares: { economy: 189, premium: 279, business: 495, first: 810 },
    baggage: { cabin: '7 kg carry-on', checked: '25 kg checked' },
    refundable: true,
    changeFee: 30,
    bookedSeats: ['1C', '2B', '5D', '5E', '6F', '8A'],
  },
  {
    flightNumber: 'SW-305',
    airline: 'Qatar Partner',
    airlineCode: 'QR',
    aircraft: 'Boeing 787-8',
    origin: AIRPORTS.KHI,
    destination: AIRPORTS.DOH,
    departureTime: '13:10',
    arrivalTime: '14:15',
    durationMinutes: 185,
    stops: 0,
    gate: 'B08',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 176, premium: 268, business: 480, first: 790 },
    baggage: { cabin: '7 kg carry-on', checked: '30 kg checked' },
    refundable: true,
    changeFee: 35,
    bookedSeats: ['2F', '5A', '10C'],
  },
  {
    flightNumber: 'SW-401',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Boeing 787-9 Dreamliner',
    origin: AIRPORTS.ISB,
    destination: AIRPORTS.LHR,
    departureTime: '11:30',
    arrivalTime: '15:55',
    durationMinutes: 505,
    stops: 0,
    gate: 'A01',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 548, premium: 948, business: 1620, first: 2590 },
    baggage: { cabin: '10 kg carry-on', checked: '40 kg checked' },
    refundable: true,
    changeFee: 50,
    bookedSeats: ['1A', '1B', '3C', '5A', '6D', '9E'],
  },
  {
    flightNumber: 'SW-408',
    airline: 'British Partner',
    airlineCode: 'BA',
    aircraft: 'Airbus A350-1000',
    origin: AIRPORTS.ISB,
    destination: AIRPORTS.LHR,
    departureTime: '02:20',
    arrivalTime: '09:10',
    durationMinutes: 650,
    stops: 1,
    stopoverCity: 'Dubai',
    gate: 'C07',
    terminal: 'T2',
    status: 'Delayed',
    fares: { economy: 515, premium: 875, business: 1490, first: 2380 },
    baggage: { cabin: '10 kg carry-on', checked: '35 kg checked' },
    refundable: true,
    changeFee: 55,
    bookedSeats: ['2D', '4A', '7C'],
  },
  {
    flightNumber: 'SW-412',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Boeing 777-200LR',
    origin: AIRPORTS.ISB,
    destination: AIRPORTS.MAN,
    departureTime: '14:00',
    arrivalTime: '18:35',
    durationMinutes: 515,
    stops: 0,
    gate: 'A07',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 532, premium: 890, business: 1510, first: 2420 },
    baggage: { cabin: '10 kg carry-on', checked: '35 kg checked' },
    refundable: true,
    changeFee: 50,
    bookedSeats: ['1D', '5F', '8B'],
  },
  {
    flightNumber: 'SW-501',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Airbus A350-900',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.KUL,
    departureTime: '20:45',
    arrivalTime: '06:30',
    durationMinutes: 405,
    stops: 1,
    stopoverCity: 'Bangkok',
    gate: 'B03',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 398, premium: 620, business: 1290, first: 1950 },
    baggage: { cabin: '7 kg carry-on', checked: '30 kg checked' },
    refundable: true,
    changeFee: 45,
    bookedSeats: ['1E', '2C', '6A', '7D'],
  },
  {
    flightNumber: 'SW-509',
    airline: 'Singapore Partner',
    airlineCode: 'SQ',
    aircraft: 'Boeing 787-10',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.SIN,
    departureTime: '23:10',
    arrivalTime: '08:25',
    durationMinutes: 375,
    stops: 0,
    gate: 'A14',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 421, premium: 665, business: 1340, first: 2100 },
    baggage: { cabin: '7 kg carry-on', checked: '35 kg checked' },
    refundable: true,
    changeFee: 40,
    bookedSeats: ['1A', '3B', '5C', '8E'],
  },
  {
    flightNumber: 'SW-602',
    airline: 'Turkish Partner',
    airlineCode: 'TK',
    aircraft: 'Boeing 787-9 Dreamliner',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.CDG,
    departureTime: '05:15',
    arrivalTime: '13:45',
    durationMinutes: 690,
    stops: 1,
    stopoverCity: 'Istanbul',
    gate: 'C04',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 562, premium: 840, business: 1580, first: 2490 },
    baggage: { cabin: '8 kg carry-on', checked: '30 kg checked' },
    refundable: true,
    changeFee: 60,
    bookedSeats: ['2B', '5A', '9A'],
  },
  {
    flightNumber: 'SW-701',
    airline: 'Qatar Partner',
    airlineCode: 'QR',
    aircraft: 'Airbus A350-1000',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.JFK,
    departureTime: '03:45',
    arrivalTime: '15:10',
    durationMinutes: 1105,
    stops: 1,
    stopoverCity: 'Doha',
    gate: 'A02',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 879, premium: 1380, business: 2650, first: 4200 },
    baggage: { cabin: '10 kg carry-on', checked: '2 × 23 kg checked' },
    refundable: true,
    changeFee: 75,
    bookedSeats: ['1A', '1F', '3D', '6B'],
  },
  {
    flightNumber: 'SW-801',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Airbus A321neo',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.JED,
    departureTime: '17:00',
    arrivalTime: '20:20',
    durationMinutes: 320,
    stops: 0,
    gate: 'D02',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 285, premium: 430, business: 790, first: 1240 },
    baggage: { cabin: '7 kg carry-on', checked: '35 kg checked' },
    refundable: true,
    changeFee: 35,
    bookedSeats: ['4A', '5C', '8F'],
  },
  {
    flightNumber: 'SW-901',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Boeing 787-9 Dreamliner',
    origin: AIRPORTS.LHR,
    destination: AIRPORTS.DXB,
    departureTime: '13:45',
    arrivalTime: '00:50',
    durationMinutes: 425,
    stops: 0,
    gate: 'T5-B22',
    terminal: 'T5',
    status: 'On Time',
    fares: { economy: 410, premium: 675, business: 1420, first: 2350 },
    baggage: { cabin: '10 kg carry-on', checked: '35 kg checked' },
    refundable: true,
    changeFee: 50,
    bookedSeats: ['1B', '4C', '7E'],
  },
  {
    flightNumber: 'SW-905',
    airline: 'Emirates Partner',
    airlineCode: 'EK',
    aircraft: 'Airbus A380-800',
    origin: AIRPORTS.DXB,
    destination: AIRPORTS.LHR,
    departureTime: '07:45',
    arrivalTime: '12:15',
    durationMinutes: 450,
    stops: 0,
    gate: 'A18',
    terminal: 'T3',
    status: 'On Time',
    fares: { economy: 445, premium: 720, business: 1550, first: 2790 },
    baggage: { cabin: '10 kg carry-on', checked: '35 kg checked' },
    refundable: true,
    changeFee: 50,
    bookedSeats: ['1A', '2D', '5B', '6C'],
  },
  {
    flightNumber: 'SW-912',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Airbus A320neo',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.DOH,
    departureTime: '10:30',
    arrivalTime: '12:25',
    durationMinutes: 235,
    stops: 0,
    gate: 'B06',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 192, premium: 295, business: 530, first: 860 },
    baggage: { cabin: '7 kg carry-on', checked: '30 kg checked' },
    refundable: true,
    changeFee: 35,
    bookedSeats: ['3C', '5A', '9B'],
  },
  {
    flightNumber: 'SW-920',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Boeing 787-9 Dreamliner',
    origin: AIRPORTS.LHE,
    destination: AIRPORTS.LHR,
    departureTime: '12:10',
    arrivalTime: '16:40',
    durationMinutes: 510,
    stops: 0,
    gate: 'A05',
    terminal: 'T1',
    status: 'On Time',
    fares: { economy: 558, premium: 925, business: 1640, first: 2620 },
    baggage: { cabin: '10 kg carry-on', checked: '40 kg checked' },
    refundable: true,
    changeFee: 50,
    bookedSeats: ['1C', '2A', '5D', '8A'],
  },
]

export async function seedDatabase({ silent = false } = {}) {
  const log = silent ? () => {} : console.log

  // 1. Seed Users (Admin + Demo Customer)
  let admin = await User.findOne({ email: 'admin@skyway.aero' })
  if (!admin) {
    admin = await User.create({
      firstName: 'M. Arsalan',
      lastName: 'Staff',
      email: 'admin@skyway.aero',
      phone: '+92 300 5550100',
      nationality: 'Pakistan',
      passwordHash: await bcrypt.hash('Admin123!', 10),
      role: 'admin',
    })
    log('Seeded admin account: admin@skyway.aero / Admin123!')
  }

  let traveller = await User.findOne({ email: 'traveller@skyway.aero' })
  if (!traveller) {
    traveller = await User.create({
      firstName: 'Ayesha',
      lastName: 'Khan',
      email: 'traveller@skyway.aero',
      phone: '+92 321 5550199',
      passportNumber: 'PK8492014',
      nationality: 'Pakistan',
      passwordHash: await bcrypt.hash('Travel123!', 10),
      role: 'customer',
    })
    log('Seeded customer account: traveller@skyway.aero / Travel123!')
  }

  // 2. Seed Destinations
  for (const dest of SEED_DESTINATIONS) {
    await Destination.updateOne({ slug: dest.slug }, { $setOnInsert: dest }, { upsert: true })
  }
  log(`Ensured ${SEED_DESTINATIONS.length} destinations exist.`)

  // 3. Seed Flights
  const createdFlights = []
  for (const flightData of SEED_FLIGHTS) {
    let flight = await Flight.findOne({ flightNumber: flightData.flightNumber })
    if (!flight) {
      flight = await Flight.create(flightData)
    }
    createdFlights.push(flight)
  }
  log(`Ensured ${createdFlights.length} flights exist.`)

  // 4. Seed Sample Booking for Demo Traveller if none exist
  const existingBookings = await Booking.countDocuments({ user: traveller._id })
  if (existingBookings === 0 && createdFlights[0]) {
    const sw101 = createdFlights[0]
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 18)
    const departDate = futureDate.toISOString().slice(0, 10)
    const returnObj = new Date(futureDate)
    returnObj.setDate(returnObj.getDate() + 6)
    const returnDate = returnObj.toISOString().slice(0, 10)

    if (!sw101.bookedSeats.includes('6A')) {
      sw101.bookedSeats.push('6A')
      await sw101.save()
    }

    await Booking.create({
      reference: 'SW7K4P',
      user: traveller._id,
      flight: sw101._id,
      tripType: 'round',
      departDate,
      returnDate,
      cabin: 'economy',
      passengers: [
        {
          type: 'adult',
          firstName: 'Ayesha',
          lastName: 'Khan',
          dateOfBirth: '1997-04-12',
          passportNumber: 'PK8492014',
          nationality: 'Pakistan',
          seatNumber: '6A',
          mealPreference: 'Halal',
        },
      ],
      seats: ['6A'],
      contact: {
        email: 'traveller@skyway.aero',
        phone: '+92 321 5550199',
        emergencyName: 'Tariq Khan',
        emergencyPhone: '+92 300 5550142',
      },
      pricing: {
        baseFare: 361,
        taxes: 43,
        seatFees: 0,
        discount: 0,
        total: 404,
      },
      paymentSummary: {
        method: 'Card',
        last4: '4242',
        cardholderName: 'Ayesha Khan',
      },
      specialRequests: 'Window seat preference',
      status: 'Confirmed',
    })
    log('Seeded sample booking SW7K4P for demo traveller.')
  }

  // 5. Seed Sample Reviews
  const existingReviews = await Review.countDocuments()
  if (existingReviews === 0 && createdFlights.length >= 3) {
    const sampleReviews = [
      {
        flight: createdFlights[0]._id,
        user: traveller._id,
        rating: 5,
        title: 'Smooth morning departure to Dubai',
        comment: 'Boarding was quick at Gate A04, cabin crew were attentive and we landed 10 minutes early.',
        cabinFlown: 'economy',
      },
      {
        flight: createdFlights[2]._id,
        user: traveller._id,
        rating: 4,
        title: 'Comfortable Dreamliner seats',
        comment: 'Great legroom and reliable entertainment screen on the Lahore to Istanbul non-stop route.',
        cabinFlown: 'premium',
      },
    ]
    for (const r of sampleReviews) {
      await Review.create(r)
      await Flight.findByIdAndUpdate(r.flight, { averageRating: r.rating, reviewCount: 1 })
    }
    log('Seeded sample passenger reviews.')
  }
}

// Run directly via `npm run seed`
const isDirectRun = process.argv[1]?.endsWith('seedData.js')
if (isDirectRun) {
  connectDatabase(env.mongoUri)
    .then(() => seedDatabase())
    .then(() => {
      console.log('SKYWAY database seed complete.')
      return disconnectDatabase()
    })
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Seed failed:', error)
      mongoose.disconnect().finally(() => process.exit(1))
    })
}
