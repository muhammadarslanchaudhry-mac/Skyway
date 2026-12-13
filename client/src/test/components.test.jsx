import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SeatMap from '../components/SeatMap.jsx'
import FlightCard from '../components/FlightCard.jsx'
import Login from '../pages/Login.jsx'
import { AuthProvider } from '../context/AuthContext.jsx'

const MOCK_FLIGHT = {
  _id: '65f000000000000000000001',
  flightNumber: 'SW-101',
  airline: 'SKYWAY Air',
  airlineCode: 'SW',
  aircraft: 'Boeing 787-9 Dreamliner',
  origin: { code: 'LHE', city: 'Lahore', country: 'Pakistan', airportName: 'Allama Iqbal' },
  destination: { code: 'DXB', city: 'Dubai', country: 'UAE', airportName: 'Dubai Int' },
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
  availableSeats: 66,
  reviewCount: 2,
  averageRating: 4.5,
}

describe('SKYWAY UI Components (Component Integration)', () => {
  it('renders SeatMap with occupied, live-held, and selectable seats', async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()

    render(
      <SeatMap
        seatRows={6}
        bookedSeats={['1A']}
        heldSeats={[{ seatId: '5B', socketId: 'other-client', holderName: 'Ali' }]}
        selectedSeats={[]}
        currentSocketId="my-client"
        maxSeats={2}
        onToggleSeat={onToggle}
      />,
    )

    const occupiedBtn = screen.getByRole('button', { name: /Seat 1A, Occupied/i })
    const heldBtn = screen.getByRole('button', { name: /Seat 5B, Held live by Ali/i })
    const openBtn = screen.getByRole('button', { name: /Seat 6A, Available/i })

    expect(occupiedBtn).toBeDisabled()
    expect(heldBtn).toBeDisabled()
    expect(openBtn).not.toBeDisabled()

    await user.click(openBtn)
    expect(onToggle).toHaveBeenCalledWith('6A')
  })

  it('renders FlightCard itinerary, fare, and disables booking for cancelled flights', () => {
    const { rerender } = render(
      <MemoryRouter>
        <FlightCard flight={MOCK_FLIGHT} cabin="economy" />
      </MemoryRouter>,
    )

    expect(screen.getByText(/SW-101/)).toBeInTheDocument()
    expect(screen.getByText('$195')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Select flight/i })).toHaveAttribute(
      'href',
      `/flights/${MOCK_FLIGHT._id}`,
    )

    rerender(
      <MemoryRouter>
        <FlightCard flight={{ ...MOCK_FLIGHT, status: 'Cancelled' }} cabin="economy" />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: /Flight Cancelled/i })).toBeDisabled()
  })

  it('fills demo credentials on Login page when clicking the quick-fill helper', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: /Customer demo/i }))
    expect(screen.getByLabelText(/Email address/i)).toHaveValue('traveller@skyway.aero')
    expect(screen.getByLabelText(/Password/i)).toHaveValue('Travel123!')
  })
})
