import { useEffect, useState } from 'react'
import {
  Headphones,
  MapPin,
  Plane,
  Plus,
  Radio,
  Send,
  Ticket,
  Trash2,
} from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import { airports } from '../data/flights.js'
import { bookingsApi, destinationsApi, flightsApi, supportApi } from '../services/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'
import { formatPrice, statusBadgeClass } from '../utils/format.js'

const FLIGHT_STATUSES = ['On Time', 'Boarding', 'Delayed', 'Cancelled']

export default function AdminDashboard() {
  const { user } = useAuth()
  const { socket, connected, connectedClients } = useSocket()

  const [activeTab, setActiveTab] = useState('flights')
  const [flights, setFlights] = useState([])
  const [destinations, setDestinations] = useState([])
  const [bookings, setBookings] = useState([])
  const [supportRooms, setSupportRooms] = useState([])
  const [activeRoom, setActiveRoom] = useState('guest-general')
  const [chatMessages, setChatMessages] = useState([])
  const [replyText, setReplyText] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // New Flight Form State
  const [showFlightForm, setShowFlightForm] = useState(false)
  const [newFlight, setNewFlight] = useState({
    flightNumber: '',
    airline: 'SKYWAY Air',
    airlineCode: 'SW',
    aircraft: 'Boeing 787-9 Dreamliner',
    originCode: 'LHE',
    destinationCode: 'DXB',
    departureTime: '10:00',
    arrivalTime: '13:30',
    durationMinutes: 210,
    stops: 0,
    gate: 'A10',
    terminal: 'T1',
    economy: 240,
  })

  // New Destination Form State
  const [showDestForm, setShowDestForm] = useState(false)
  const [newDest, setNewDest] = useState({
    slug: '',
    city: '',
    country: '',
    airportCode: 'DXB',
    image: 'photo-1512453979798-5ea266f8880c',
    alt: 'City skyline view',
    description: '',
    fromPrice: 299,
    tag: 'City break',
    bestSeason: 'Year-round',
  })

  const flash = (msg) => {
    setError('')
    setNotice(msg)
    setTimeout(() => setNotice(''), 5000)
  }

  useEffect(() => {
    let active = true
    Promise.all([
      flightsApi.list(),
      destinationsApi.list(),
      bookingsApi.list({ all: 'true' }),
      supportApi.rooms(),
    ])
      .then(([fRes, dRes, bRes, rRes]) => {
        if (!active) return
        setFlights(fRes.flights ?? [])
        setDestinations(dRes.destinations ?? [])
        setBookings(bRes.bookings ?? [])
        const rooms = rRes.rooms ?? []
        setSupportRooms(rooms)
        if (rooms.length > 0 && activeRoom === 'guest-general') {
          setActiveRoom(rooms[0].roomId)
        }
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    return () => {
      active = false
    }
  }, [activeRoom])

  // Load chat messages when active room changes
  useEffect(() => {
    if (!activeRoom) return
    supportApi
      .messages(activeRoom)
      .then((res) => setChatMessages(res.messages ?? []))
      .catch(() => {})
  }, [activeRoom])

  // Join staff WebSocket room for real-time support & booking feeds
  useEffect(() => {
    if (!socket) return undefined
    socket.emit('support:join', { roomId: activeRoom || 'guest-general', role: 'admin' })

    const onSupportMsg = (msg) => {
      if (msg.roomId === activeRoom) {
        setChatMessages((current) => (current.some((m) => m.id === msg.id) ? current : [...current, msg]))
      }
      setSupportRooms((current) => {
        const filtered = current.filter((r) => r.roomId !== msg.roomId)
        return [
          {
            roomId: msg.roomId,
            lastMessage: msg.text,
            lastSender: msg.senderName,
            lastAt: msg.createdAt,
            count: (current.find((r) => r.roomId === msg.roomId)?.count || 0) + 1,
          },
          ...filtered,
        ]
      })
    }

    const onFlightUpdated = ({ flight }) => {
      if (!flight?._id) return
      setFlights((current) => current.map((f) => (f._id === flight._id ? flight : f)))
    }

    socket.on('support:message', onSupportMsg)
    socket.on('flight:updated', onFlightUpdated)
    return () => {
      socket.off('support:message', onSupportMsg)
      socket.off('flight:updated', onFlightUpdated)
    }
  }, [socket, activeRoom])

  const handleQuickFlightUpdate = async (flightId, changes, label) => {
    try {
      const res = await flightsApi.update(flightId, changes)
      setFlights((current) => current.map((f) => (f._id === flightId ? res.flight : f)))
      flash(`Broadcasted live update (${label}) to all connected clients.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCreateFlight = async (event) => {
    event.preventDefault()
    setError('')
    const origin = airports.find((a) => a.code === newFlight.originCode)
    const dest = airports.find((a) => a.code === newFlight.destinationCode)
    if (!origin || !dest || origin.code === dest.code) {
      setError('Origin and destination must be different airports.')
      return
    }

    const econ = Number(newFlight.economy)
    try {
      const res = await flightsApi.create({
        flightNumber: newFlight.flightNumber.toUpperCase(),
        airline: newFlight.airline,
        airlineCode: newFlight.airlineCode.toUpperCase(),
        aircraft: newFlight.aircraft,
        origin: { code: origin.code, city: origin.city, country: origin.country, airportName: origin.name },
        destination: { code: dest.code, city: dest.city, country: dest.country, airportName: dest.name },
        departureTime: newFlight.departureTime,
        arrivalTime: newFlight.arrivalTime,
        durationMinutes: Number(newFlight.durationMinutes),
        stops: Number(newFlight.stops),
        gate: newFlight.gate.toUpperCase(),
        terminal: newFlight.terminal.toUpperCase(),
        fares: {
          economy: econ,
          premium: Math.round(econ * 1.45),
          business: Math.round(econ * 2.35),
          first: Math.round(econ * 3.4),
        },
      })
      setFlights((current) => [res.flight, ...current])
      setShowFlightForm(false)
      setNewFlight((f) => ({ ...f, flightNumber: '' }))
      flash(`Created flight ${res.flight.flightNumber} and published live.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDeleteFlight = async (flight) => {
    try {
      await flightsApi.remove(flight._id, true)
      setFlights((current) => current.filter((f) => f._id !== flight._id))
      flash(`Removed flight ${flight.flightNumber}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCreateDestination = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const res = await destinationsApi.create({
        ...newDest,
        slug: newDest.slug || newDest.city.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        fromPrice: Number(newDest.fromPrice),
      })
      setDestinations((current) => [res.destination, ...current])
      setShowDestForm(false)
      setNewDest({
        slug: '',
        city: '',
        country: '',
        airportCode: 'DXB',
        image: 'photo-1512453979798-5ea266f8880c',
        alt: 'City skyline view',
        description: '',
        fromPrice: 299,
        tag: 'City break',
        bestSeason: 'Year-round',
      })
      flash(`Added destination ${res.destination.city}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDeleteDestination = async (dest) => {
    try {
      await destinationsApi.remove(dest._id)
      setDestinations((current) => current.filter((d) => d._id !== dest._id))
      flash(`Deleted destination ${dest.city}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleBookingStatus = async (bookingId, status) => {
    try {
      const res = await bookingsApi.update(bookingId, { status })
      setBookings((current) => current.map((b) => (b._id === bookingId ? res.booking : b)))
      flash(`Booking ${res.booking.reference} marked as ${status}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSendStaffReply = (event) => {
    event.preventDefault()
    if (!replyText.trim() || !socket) return
    socket.emit('support:message', {
      roomId: activeRoom,
      senderId: user.id,
      senderName: `${user.firstName} ${user.lastName}`,
      senderRole: 'admin',
      text: replyText.trim(),
    })
    setReplyText('')
  }

  const totalRevenue = bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (b.pricing?.total || 0), 0)

  return (
    <>
      <PageIntro
        eyebrow="Airline Staff Operations Portal (RBAC Admin)"
        title="SKYWAY Operations Console"
        description="Manage flights, destinations and bookings in MongoDB. Flight status or gate changes broadcast live to every connected browser via Socket.IO."
      >
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-navy-800 shadow-card">
            <Radio className={`h-3.5 w-3.5 ${connected ? 'text-emerald-600' : 'text-danger'}`} />
            {connected ? `${connectedClients} live WebSocket client(s)` : 'Disconnected'}
          </span>
        </div>
      </PageIntro>

      <section className="section">
        <div className="container-page space-y-6">
          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-5">
              <p className="text-xs font-semibold text-navy-600 uppercase">Scheduled Flights</p>
              <p className="mt-1 text-2xl font-bold text-navy-900">{flights.length}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold text-navy-600 uppercase">Total Bookings</p>
              <p className="mt-1 text-2xl font-bold text-navy-900">{bookings.length}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold text-navy-600 uppercase">Active Revenue</p>
              <p className="mt-1 text-2xl font-bold text-navy-900">{formatPrice(totalRevenue)}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold text-navy-600 uppercase">Destinations</p>
              <p className="mt-1 text-2xl font-bold text-navy-900">{destinations.length}</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-line pb-4">
            {[
              { id: 'flights', label: 'Flights CRUD', icon: Plane },
              { id: 'bookings', label: 'All Bookings', icon: Ticket },
              { id: 'destinations', label: 'Destinations CRUD', icon: MapPin },
              { id: 'support', label: 'Live Support Desk', icon: Headphones },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`btn py-2 text-xs ${activeTab === id ? 'btn-primary' : 'btn-outline'}`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {notice && (
            <div role="status" className="rounded-lg bg-success-soft px-4 py-3 text-sm font-medium text-success">
              {notice}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {error}
            </div>
          )}

          {/* TAB 1: FLIGHTS CRUD */}
          {activeTab === 'flights' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Manage flight schedules & live status</h2>
                <button
                  type="button"
                  onClick={() => setShowFlightForm((v) => !v)}
                  className="btn btn-accent py-2 text-xs"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {showFlightForm ? 'Close form' : 'Add new flight'}
                </button>
              </div>

              {showFlightForm && (
                <form onSubmit={handleCreateFlight} className="card grid gap-4 p-6 sm:grid-cols-3">
                  <div>
                    <label htmlFor="f-num" className="field-label">Flight Number *</label>
                    <input
                      id="f-num"
                      required
                      placeholder="SW-999"
                      value={newFlight.flightNumber}
                      onChange={(e) => setNewFlight((f) => ({ ...f, flightNumber: e.target.value }))}
                      className="field-control h-10 uppercase"
                    />
                  </div>
                  <div>
                    <label htmlFor="f-airline" className="field-label">Airline *</label>
                    <input
                      id="f-airline"
                      required
                      value={newFlight.airline}
                      onChange={(e) => setNewFlight((f) => ({ ...f, airline: e.target.value }))}
                      className="field-control h-10"
                    />
                  </div>
                  <div>
                    <label htmlFor="f-econ" className="field-label">Economy Fare (USD) *</label>
                    <input
                      id="f-econ"
                      type="number"
                      min={50}
                      required
                      value={newFlight.economy}
                      onChange={(e) => setNewFlight((f) => ({ ...f, economy: e.target.value }))}
                      className="field-control h-10"
                    />
                  </div>
                  <div>
                    <label htmlFor="f-from" className="field-label">Origin</label>
                    <select
                      id="f-from"
                      value={newFlight.originCode}
                      onChange={(e) => setNewFlight((f) => ({ ...f, originCode: e.target.value }))}
                      className="field-control h-10"
                    >
                      {airports.map((a) => (
                        <option key={a.code} value={a.code}>{a.city} ({a.code})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="f-to" className="field-label">Destination</label>
                    <select
                      id="f-to"
                      value={newFlight.destinationCode}
                      onChange={(e) => setNewFlight((f) => ({ ...f, destinationCode: e.target.value }))}
                      className="field-control h-10"
                    >
                      {airports.map((a) => (
                        <option key={a.code} value={a.code}>{a.city} ({a.code})</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="f-dep" className="field-label">Departs</label>
                      <input
                        id="f-dep"
                        value={newFlight.departureTime}
                        onChange={(e) => setNewFlight((f) => ({ ...f, departureTime: e.target.value }))}
                        className="field-control h-10"
                      />
                    </div>
                    <div>
                      <label htmlFor="f-arr" className="field-label">Arrives</label>
                      <input
                        id="f-arr"
                        value={newFlight.arrivalTime}
                        onChange={(e) => setNewFlight((f) => ({ ...f, arrivalTime: e.target.value }))}
                        className="field-control h-10"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="f-dur" className="field-label">Duration (mins)</label>
                    <input
                      id="f-dur"
                      type="number"
                      min={30}
                      value={newFlight.durationMinutes}
                      onChange={(e) => setNewFlight((f) => ({ ...f, durationMinutes: e.target.value }))}
                      className="field-control h-10"
                    />
                  </div>
                  <div>
                    <label htmlFor="f-gate" className="field-label">Gate</label>
                    <input
                      id="f-gate"
                      value={newFlight.gate}
                      onChange={(e) => setNewFlight((f) => ({ ...f, gate: e.target.value }))}
                      className="field-control h-10 uppercase"
                    />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="btn btn-primary h-10 w-full">
                      Create flight
                    </button>
                  </div>
                </form>
              )}

              <div className="card overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-surface text-xs text-navy-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Flight</th>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Schedule</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Economy</th>
                      <th className="px-4 py-3">Gate</th>
                      <th className="px-4 py-3">Live Status (Broadcasts)</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {flights.map((flight) => (
                      <tr key={flight._id} className="hover:bg-surface/60">
                        <td className="px-4 py-3 font-semibold text-navy-900">
                          {flight.flightNumber}
                          <span className="block text-xs font-normal text-muted">{flight.airline}</span>
                        </td>
                        <td className="px-4 py-3">
                          {flight.origin?.code} → {flight.destination?.code}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted">
                          {flight.departureTime} – {flight.arrivalTime}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium">
                          {flight.availableSeats}/{flight.totalSeats}
                        </td>
                        <td className="px-4 py-3 font-semibold">{formatPrice(flight.fares?.economy)}</td>
                        <td className="px-4 py-3 font-mono text-xs">{flight.gate}</td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Status for ${flight.flightNumber}`}
                            value={flight.status}
                            onChange={(e) =>
                              handleQuickFlightUpdate(flight._id, { status: e.target.value }, `${flight.flightNumber} → ${e.target.value}`)
                            }
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(flight.status)}`}
                          >
                            {FLIGHT_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteFlight(flight)}
                            aria-label={`Delete flight ${flight.flightNumber}`}
                            className="rounded-md p-1.5 text-navy-400 hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: ALL BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-surface text-xs text-navy-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">PNR</th>
                    <th className="px-4 py-3">Traveller</th>
                    <th className="px-4 py-3">Flight</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td className="px-4 py-3 font-mono font-bold text-navy-900">{b.reference}</td>
                      <td className="px-4 py-3">
                        {b.user?.firstName} {b.user?.lastName}
                        <span className="block text-xs text-muted">{b.contact?.email}</span>
                      </td>
                      <td className="px-4 py-3">
                        {b.flight?.flightNumber} ({b.flight?.origin?.code} → {b.flight?.destination?.code})
                      </td>
                      <td className="px-4 py-3 text-xs">{b.seats?.join(', ') || '—'}</td>
                      <td className="px-4 py-3 font-semibold">{formatPrice(b.pricing?.total)}</td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Booking status for ${b.reference}`}
                          value={b.status}
                          onChange={(e) => handleBookingStatus(b._id, e.target.value)}
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(b.status)}`}
                        >
                          {['Confirmed', 'Checked-In', 'Cancelled'].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: DESTINATIONS CRUD */}
          {activeTab === 'destinations' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Manage featured destinations</h2>
                <button
                  type="button"
                  onClick={() => setShowDestForm((v) => !v)}
                  className="btn btn-accent py-2 text-xs"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {showDestForm ? 'Close form' : 'Add destination'}
                </button>
              </div>

              {showDestForm && (
                <form onSubmit={handleCreateDestination} className="card grid gap-4 p-6 sm:grid-cols-3">
                  <div>
                    <label htmlFor="d-city" className="field-label">City *</label>
                    <input
                      id="d-city"
                      required
                      value={newDest.city}
                      onChange={(e) => setNewDest((d) => ({ ...d, city: e.target.value }))}
                      className="field-control h-10"
                      placeholder="Tokyo"
                    />
                  </div>
                  <div>
                    <label htmlFor="d-country" className="field-label">Country *</label>
                    <input
                      id="d-country"
                      required
                      value={newDest.country}
                      onChange={(e) => setNewDest((d) => ({ ...d, country: e.target.value }))}
                      className="field-control h-10"
                      placeholder="Japan"
                    />
                  </div>
                  <div>
                    <label htmlFor="d-code" className="field-label">IATA Code *</label>
                    <input
                      id="d-code"
                      required
                      maxLength={3}
                      value={newDest.airportCode}
                      onChange={(e) => setNewDest((d) => ({ ...d, airportCode: e.target.value.toUpperCase() }))}
                      className="field-control h-10 uppercase"
                    />
                  </div>
                  <div>
                    <label htmlFor="d-price" className="field-label">From Price (USD) *</label>
                    <input
                      id="d-price"
                      type="number"
                      min={50}
                      required
                      value={newDest.fromPrice}
                      onChange={(e) => setNewDest((d) => ({ ...d, fromPrice: e.target.value }))}
                      className="field-control h-10"
                    />
                  </div>
                  <div>
                    <label htmlFor="d-tag" className="field-label">Category Tag</label>
                    <select
                      id="d-tag"
                      value={newDest.tag}
                      onChange={(e) => setNewDest((d) => ({ ...d, tag: e.target.value }))}
                      className="field-control h-10"
                    >
                      {['City break', 'Culture', 'Food', 'Family', 'Stopover'].map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="d-season" className="field-label">Best Season</label>
                    <input
                      id="d-season"
                      value={newDest.bestSeason}
                      onChange={(e) => setNewDest((d) => ({ ...d, bestSeason: e.target.value }))}
                      className="field-control h-10"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="d-desc" className="field-label">Description *</label>
                    <input
                      id="d-desc"
                      required
                      minLength={10}
                      value={newDest.description}
                      onChange={(e) => setNewDest((d) => ({ ...d, description: e.target.value }))}
                      className="field-control h-10"
                      placeholder="Short editorial overview for travellers..."
                    />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="btn btn-primary h-10 w-full">
                      Save destination
                    </button>
                  </div>
                </form>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {destinations.map((dest) => (
                  <div key={dest._id} className="card flex items-start justify-between gap-3 p-4">
                    <div>
                      <p className="font-semibold text-navy-900">
                        {dest.city} ({dest.airportCode})
                      </p>
                      <p className="text-xs text-muted">
                        {dest.country} · {dest.tag} · From {formatPrice(dest.fromPrice)}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-ink">{dest.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDestination(dest)}
                      aria-label={`Delete ${dest.city}`}
                      className="rounded-md p-1.5 text-navy-400 hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: LIVE STAFF SUPPORT DESK */}
          {activeTab === 'support' && (
            <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
              <aside className="card p-4">
                <h2 className="text-sm font-semibold text-navy-900">Active customer threads</h2>
                <ul className="mt-3 space-y-2">
                  {(supportRooms.length > 0
                    ? supportRooms
                    : [{ roomId: 'guest-general', lastSender: 'General lobby', lastMessage: 'No messages yet' }]
                  ).map((room) => (
                    <li key={room.roomId}>
                      <button
                        type="button"
                        onClick={() => setActiveRoom(room.roomId)}
                        className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                          activeRoom === room.roomId
                            ? 'border-sky-brand-500 bg-sky-brand-50'
                            : 'border-line bg-white hover:bg-surface'
                        }`}
                      >
                        <p className="font-semibold text-navy-900">{room.roomId}</p>
                        <p className="mt-0.5 truncate text-muted">{room.lastMessage}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              </aside>

              <div className="card flex h-[420px] flex-col overflow-hidden">
                <div className="border-b border-line bg-surface px-4 py-3 text-sm font-semibold text-navy-900">
                  Live WebSocket Thread: {activeRoom}
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-muted">
                      Waiting for messages in room <code>{activeRoom}</code>. Open the Live Support widget in another
                      browser tab to chat in real time!
                    </p>
                  ) : (
                    chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${msg.senderRole === 'admin' ? 'items-end' : 'items-start'}`}
                      >
                        <span className="mb-0.5 text-[11px] text-muted">{msg.senderName}</span>
                        <div
                          className={`max-w-[75%] rounded-lg px-3 py-2 text-xs ${
                            msg.senderRole === 'admin'
                              ? 'bg-navy-900 text-white'
                              : 'border border-line bg-surface text-ink'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleSendStaffReply} className="flex gap-2 border-t border-line p-3">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${activeRoom}...`}
                    className="field-control h-10 flex-1"
                  />
                  <button type="submit" disabled={!replyText.trim()} className="btn btn-accent h-10">
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Reply
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
