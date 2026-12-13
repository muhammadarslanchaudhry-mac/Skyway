import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Plane,
  Shield,
  Ticket,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'
import PageIntro from '../components/PageIntro.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useBooking } from '../context/BookingContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'
import { getCabinLabel } from '../data/flights.js'
import { formatDisplayDate, formatPrice, statusBadgeClass } from '../utils/format.js'

export default function Dashboard() {
  const { user, isAdmin, updateProfile, changePassword } = useAuth()
  const { bookings, bookingsLoading, fetchBookings, updateBooking, cancelBooking } = useBooking()
  const { socket } = useSocket()

  const [tab, setTab] = useState('bookings')
  const [statusFilter, setStatusFilter] = useState('All')
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  // Modify booking modal state
  const [editing, setEditing] = useState(null)
  const [editPhone, setEditPhone] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editRequests, setEditRequests] = useState('')
  const [editSeatsText, setEditSeatsText] = useState('')
  const [editBusy, setEditBusy] = useState(false)

  // Profile form state
  const [profile, setProfile] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    passportNumber: user?.passportNumber || '',
    nationality: user?.nationality || '',
  })
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' })

  useEffect(() => {
    fetchBookings()
  }, [fetchBookings])

  // Refresh bookings automatically if a flight's status or gate changes via WebSockets
  useEffect(() => {
    if (!socket) return undefined
    const onFlightUpdated = () => {
      fetchBookings()
    }
    socket.on('flight:updated', onFlightUpdated)
    return () => socket.off('flight:updated', onFlightUpdated)
  }, [socket, fetchBookings])

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'All') return bookings
    return bookings.filter((b) => b.status === statusFilter)
  }, [bookings, statusFilter])

  const stats = useMemo(
    () => ({
      total: bookings.length,
      confirmed: bookings.filter((b) => b.status === 'Confirmed').length,
      checkedIn: bookings.filter((b) => b.status === 'Checked-In').length,
      cancelled: bookings.filter((b) => b.status === 'Cancelled').length,
    }),
    [bookings],
  )

  const showSuccess = (msg) => {
    setError('')
    setFeedback(msg)
    setTimeout(() => setFeedback(''), 5000)
  }

  const handleCheckIn = async (booking) => {
    const res = await updateBooking(booking._id, { status: 'Checked-In' })
    if (!res.ok) setError(res.error)
    else showSuccess(`Checked in for ${booking.reference}! Boarding pass is ready.`)
  }

  const handleCancel = async (booking) => {
    const res = await cancelBooking(booking._id)
    if (!res.ok) setError(res.error)
    else showSuccess(`Booking ${booking.reference} cancelled and seats released live.`)
  }

  const openEditModal = (booking) => {
    setEditing(booking)
    setEditEmail(booking.contact?.email || '')
    setEditPhone(booking.contact?.phone || '')
    setEditRequests(booking.specialRequests || '')
    setEditSeatsText((booking.seats || []).join(', '))
  }

  const handleSaveBookingEdit = async (event) => {
    event.preventDefault()
    if (!editing) return
    setEditBusy(true)

    const parsedSeats = editSeatsText
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)

    const changes = {
      contact: { email: editEmail, phone: editPhone },
      specialRequests: editRequests,
    }
    if (parsedSeats.length > 0) {
      changes.seats = parsedSeats
    }

    const res = await updateBooking(editing._id, changes)
    setEditBusy(false)

    if (!res.ok) {
      setError(res.error)
      return
    }
    setEditing(null)
    showSuccess(`Updated booking ${editing.reference}.`)
  }

  const handleProfileSave = async (event) => {
    event.preventDefault()
    const res = await updateProfile(profile)
    if (!res.ok) setError(res.error)
    else showSuccess('Profile updated successfully.')
  }

  const handlePasswordSave = async (event) => {
    event.preventDefault()
    const res = await changePassword(pwForm)
    if (!res.ok) setError(res.error)
    else {
      setPwForm({ currentPassword: '', newPassword: '' })
      showSuccess('Password changed successfully.')
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="My SKYWAY Account"
        title={`Welcome, ${user?.firstName} ${user?.lastName}`}
        description="View your upcoming flights, check in online, update passenger contact or seats, or cancel reservations."
      >
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`btn py-2 text-xs ${tab === 'bookings' ? 'btn-primary' : 'btn-outline'}`}
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            My Bookings ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`btn py-2 text-xs ${tab === 'profile' ? 'btn-primary' : 'btn-outline'}`}
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Profile & Security
          </button>
          {isAdmin && (
            <Link to="/admin" className="btn btn-accent py-2 text-xs">
              <Shield className="h-4 w-4" aria-hidden="true" />
              Open Staff Operations Portal
            </Link>
          )}
        </div>
      </PageIntro>

      <section className="section">
        <div className="container-page space-y-6">
          {feedback && (
            <div role="status" className="rounded-lg bg-success-soft px-4 py-3 text-sm font-medium text-success">
              {feedback}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {error}
            </div>
          )}

          {tab === 'bookings' ? (
            <>
              {/* Metrics */}
              <div className="grid gap-4 sm:grid-cols-4">
                {[
                  { label: 'Total Trips', value: stats.total },
                  { label: 'Confirmed', value: stats.confirmed },
                  { label: 'Checked-In', value: stats.checkedIn },
                  { label: 'Cancelled', value: stats.cancelled },
                ].map((metric) => (
                  <div key={metric.label} className="card p-4">
                    <p className="text-xs font-semibold text-navy-600 uppercase">{metric.label}</p>
                    <p className="mt-1 text-2xl font-bold text-navy-900">{metric.value}</p>
                  </div>
                ))}
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {['All', 'Confirmed', 'Checked-In', 'Cancelled'].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        statusFilter === status
                          ? 'bg-navy-900 text-white'
                          : 'border border-line bg-white text-navy-700 hover:bg-navy-50'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <Link to="/flights" className="btn btn-primary py-2 text-xs">
                  <Plane className="h-4 w-4" aria-hidden="true" />
                  Book a new flight
                </Link>
              </div>

              {bookingsLoading ? (
                <div className="card p-10 text-center text-sm text-muted">Loading your bookings...</div>
              ) : filteredBookings.length === 0 ? (
                <div className="card p-10 text-center">
                  <Ticket className="mx-auto h-10 w-10 text-navy-300" aria-hidden="true" />
                  <h2 className="mt-4 text-lg font-semibold">No bookings found</h2>
                  <p className="mt-1 text-sm text-muted">
                    Search our flights to create your first reservation with live seat selection.
                  </p>
                  <Link to="/flights" className="btn btn-primary mt-5">
                    Search flights
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredBookings.map((booking) => {
                    const flight = booking.flight
                    const isCancelled = booking.status === 'Cancelled'
                    return (
                      <article key={booking._id} className="card overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3.5 text-sm">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-base font-bold tracking-wider text-navy-900">
                              {booking.reference}
                            </span>
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(booking.status)}`}>
                              {booking.status}
                            </span>
                            {flight?.status && (
                              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(flight.status)}`}>
                                Flight: {flight.status} · Gate {flight.gate}
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-navy-900">
                            {formatPrice(booking.pricing?.total)}
                          </p>
                        </div>

                        <div className="grid gap-6 p-5 lg:grid-cols-[1fr_auto] lg:items-center">
                          <div className="space-y-3">
                            {flight ? (
                              <div className="flex flex-wrap items-center gap-4">
                                <div>
                                  <p className="text-xl font-bold text-navy-900">
                                    {flight.origin?.code} → {flight.destination?.code}
                                  </p>
                                  <p className="text-xs text-muted">
                                    {flight.origin?.city} to {flight.destination?.city} · {flight.airline}{' '}
                                    {flight.flightNumber}
                                  </p>
                                </div>
                                <div className="text-xs text-muted">
                                  <p>
                                    Depart: <strong className="text-navy-800">{formatDisplayDate(booking.departDate)}</strong>{' '}
                                    at {flight.departureTime}
                                  </p>
                                  {booking.returnDate && (
                                    <p>
                                      Return: <strong className="text-navy-800">{formatDisplayDate(booking.returnDate)}</strong>
                                    </p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <p className="text-sm text-muted">Flight record unavailable</p>
                            )}

                            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                              <span>Cabin: {getCabinLabel(booking.cabin)}</span>
                              <span>
                                Passengers:{' '}
                                {booking.passengers?.map((p) => `${p.firstName} ${p.lastName}`).join(', ')}
                              </span>
                              <span>
                                Seats: {booking.seats?.length > 0 ? booking.seats.join(', ') : 'At check-in'}
                              </span>
                              {booking.specialRequests && <span>Notes: {booking.specialRequests}</span>}
                            </div>
                          </div>

                          {!isCancelled && (
                            <div className="flex flex-wrap gap-2">
                              {booking.status === 'Confirmed' && (
                                <button
                                  type="button"
                                  onClick={() => handleCheckIn(booking)}
                                  className="btn btn-accent py-2 text-xs"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  Check in
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditModal(booking)}
                                className="btn btn-outline py-2 text-xs"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                Modify
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancel(booking)}
                                className="btn border border-danger/30 bg-white py-2 text-xs text-danger hover:bg-danger-soft"
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </>
          ) : (
            /* Profile & Password Tab */
            <div className="grid gap-8 lg:grid-cols-2">
              <form onSubmit={handleProfileSave} className="card space-y-4 p-6">
                <h2 className="text-lg font-semibold">Traveller profile</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-first" className="field-label">
                      First name
                    </label>
                    <input
                      id="prof-first"
                      type="text"
                      required
                      value={profile.firstName}
                      onChange={(e) => setProfile((p) => ({ ...p, firstName: e.target.value }))}
                      className="field-control"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-last" className="field-label">
                      Last name
                    </label>
                    <input
                      id="prof-last"
                      type="text"
                      required
                      value={profile.lastName}
                      onChange={(e) => setProfile((p) => ({ ...p, lastName: e.target.value }))}
                      className="field-control"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="prof-phone" className="field-label">
                    Phone
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    className="field-control"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-passport" className="field-label">
                      Passport number
                    </label>
                    <input
                      id="prof-passport"
                      type="text"
                      value={profile.passportNumber}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, passportNumber: e.target.value.toUpperCase() }))
                      }
                      className="field-control"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-nat" className="field-label">
                      Nationality
                    </label>
                    <input
                      id="prof-nat"
                      type="text"
                      value={profile.nationality}
                      onChange={(e) => setProfile((p) => ({ ...p, nationality: e.target.value }))}
                      className="field-control"
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary">
                  Save profile changes
                </button>
              </form>

              <form onSubmit={handlePasswordSave} className="card h-fit space-y-4 p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <KeyRound className="h-5 w-5 text-sky-brand-500" aria-hidden="true" />
                  Change password
                </h2>
                <div>
                  <label htmlFor="pw-current" className="field-label">
                    Current password
                  </label>
                  <input
                    id="pw-current"
                    type="password"
                    required
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                    className="field-control"
                  />
                </div>
                <div>
                  <label htmlFor="pw-new" className="field-label">
                    New password (min 8 chars)
                  </label>
                  <input
                    id="pw-new"
                    type="password"
                    required
                    minLength={8}
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                    className="field-control"
                  />
                </div>
                <button type="submit" className="btn btn-outline">
                  Update password
                </button>
              </form>
            </div>
          )}
        </div>
      </section>

      {/* Modify Booking Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Modify booking ${editing.reference}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4"
        >
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-lg font-semibold">Modify booking {editing.reference}</h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="rounded-md p-1 text-navy-500 hover:bg-navy-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBookingEdit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="edit-email" className="field-label">
                  Contact email
                </label>
                <input
                  id="edit-email"
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-phone" className="field-label">
                  Contact phone
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="field-control"
                />
              </div>
              <div>
                <label htmlFor="edit-seats" className="field-label">
                  Assigned seats (comma-separated, e.g. 6A, 6B)
                </label>
                <input
                  id="edit-seats"
                  type="text"
                  value={editSeatsText}
                  onChange={(e) => setEditSeatsText(e.target.value.toUpperCase())}
                  className="field-control"
                  placeholder="6A"
                />
              </div>
              <div>
                <label htmlFor="edit-req" className="field-label">
                  Special requests
                </label>
                <textarea
                  id="edit-req"
                  rows={2}
                  value={editRequests}
                  onChange={(e) => setEditRequests(e.target.value)}
                  className="w-full rounded-lg border border-navy-200 p-3 text-sm focus:border-sky-brand-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={editBusy} className="btn btn-primary">
                  {editBusy ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
