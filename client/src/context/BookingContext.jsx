import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { bookingsApi } from '../services/api.js'
import { defaultSearch } from '../utils/search.js'

const BookingContext = createContext(null)

export function BookingProvider({ children }) {
  const [search, setSearch] = useState(() => defaultSearch())
  const [selectedFlight, setSelectedFlight] = useState(null)
  const [selectedSeats, setSelectedSeats] = useState([])
  const [passengers, setPassengers] = useState([])
  const [contact, setContact] = useState(null)
  const [specialRequests, setSpecialRequests] = useState('')
  const [latestBooking, setLatestBooking] = useState(null)
  const [bookings, setBookings] = useState([])
  const [bookingsLoading, setBookingsLoading] = useState(false)

  const fetchBookings = useCallback(async (params = {}) => {
    setBookingsLoading(true)
    try {
      const res = await bookingsApi.list(params)
      setBookings(res.bookings ?? [])
      return { ok: true, bookings: res.bookings ?? [] }
    } catch (error) {
      return { ok: false, error: error.message }
    } finally {
      setBookingsLoading(false)
    }
  }, [])

  const submitBooking = useCallback(
    async ({ promoCode = '', paymentSummary }) => {
      if (!selectedFlight) {
        return { ok: false, error: 'Please select a flight first.' }
      }

      const payload = {
        flightId: selectedFlight._id,
        tripType: search?.tripType || 'round',
        departDate: search?.departDate || defaultSearch().departDate,
        returnDate: search?.tripType === 'round' ? search?.returnDate || '' : '',
        cabin: search?.cabin || 'economy',
        passengers,
        seats: selectedSeats,
        contact,
        promoCode,
        specialRequests,
        paymentSummary,
      }

      try {
        const res = await bookingsApi.create(payload)
        setLatestBooking(res.booking)
        setBookings((current) => [res.booking, ...current])
        return { ok: true, booking: res.booking }
      } catch (error) {
        return { ok: false, error: error.message }
      }
    },
    [selectedFlight, search, passengers, selectedSeats, contact, specialRequests],
  )

  const updateBooking = useCallback(async (id, changes) => {
    try {
      const res = await bookingsApi.update(id, changes)
      setBookings((current) => current.map((b) => (b._id === id ? res.booking : b)))
      return { ok: true, booking: res.booking }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }, [])

  const cancelBooking = useCallback(async (id) => {
    try {
      const res = await bookingsApi.cancel(id)
      setBookings((current) => current.map((b) => (b._id === id ? res.booking : b)))
      return { ok: true, booking: res.booking }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }, [])

  const resetBooking = useCallback(() => {
    setSelectedFlight(null)
    setSelectedSeats([])
    setPassengers([])
    setContact(null)
    setSpecialRequests('')
  }, [])

  const value = useMemo(
    () => ({
      search,
      setSearch,
      selectedFlight,
      setSelectedFlight,
      selectedSeats,
      setSelectedSeats,
      passengers,
      setPassengers,
      contact,
      setContact,
      specialRequests,
      setSpecialRequests,
      latestBooking,
      setLatestBooking,
      bookings,
      bookingsLoading,
      fetchBookings,
      submitBooking,
      updateBooking,
      cancelBooking,
      resetBooking,
    }),
    [
      search,
      selectedFlight,
      selectedSeats,
      passengers,
      contact,
      specialRequests,
      latestBooking,
      bookings,
      bookingsLoading,
      fetchBookings,
      submitBooking,
      updateBooking,
      cancelBooking,
      resetBooking,
    ],
  )

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useBooking() {
  const context = useContext(BookingContext)
  if (!context) throw new Error('useBooking must be used inside <BookingProvider>.')
  return context
}
