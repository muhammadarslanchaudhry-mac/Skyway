import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import FlightResults from './pages/FlightResults.jsx'
import FlightDetails from './pages/FlightDetails.jsx'
import PassengerDetails from './pages/PassengerDetails.jsx'
import Payment from './pages/Payment.jsx'
import BookingConfirmation from './pages/BookingConfirmation.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Dashboard from './pages/Dashboard.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import Destinations from './pages/Destinations.jsx'
import About from './pages/About.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />

        {/* Search and booking flow */}
        <Route path="flights" element={<FlightResults />} />
        <Route path="flights/:flightId" element={<FlightDetails />} />
        <Route path="booking/passengers" element={<PassengerDetails />} />
        <Route path="booking/payment" element={<Payment />} />
        <Route path="booking/confirmation" element={<BookingConfirmation />} />

        {/* Account & Staff Operations */}
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Information */}
        <Route path="destinations" element={<Destinations />} />
        <Route path="about" element={<About />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
