import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import mongoose from 'mongoose'
import { env } from './config/env.js'
import authRoutes from './routes/authRoutes.js'
import flightRoutes from './routes/flightRoutes.js'
import bookingRoutes from './routes/bookingRoutes.js'
import destinationRoutes from './routes/destinationRoutes.js'
import reviewRoutes from './routes/reviewRoutes.js'
import supportRoutes from './routes/supportRoutes.js'
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js'

export function createApp({ socketManager = null } = {}) {
  const app = express()
  app.set('trust proxy', 1)

  if (socketManager) {
    app.set('socketManager', socketManager)
  }

  app.use(helmet({ crossOriginResourcePolicy: false }))

  const allowedOrigins = env.corsOrigin.split(',').map((origin) => origin.trim())
  app.use(
    cors({
      origin: (origin, callback) => {
        const allowed = !origin || env.corsOrigin === '*' || allowedOrigins.includes(origin)
        callback(null, allowed)
      },
      credentials: true,
    }),
  )

  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'))
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'skyway-api',
      status: 'healthy',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    })
  })

  app.use('/api/auth', authRoutes)
  app.use('/api/flights', flightRoutes)
  app.use('/api/bookings', bookingRoutes)
  app.use('/api/destinations', destinationRoutes)
  app.use('/api/reviews', reviewRoutes)
  app.use('/api/support', supportRoutes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
