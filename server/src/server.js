import http from 'node:http'
import { env } from './config/env.js'
import { connectDatabase } from './config/db.js'
import { createApp } from './app.js'
import { createSocketManager } from './sockets/socketManager.js'
import { seedDatabase } from './seed/seedData.js'
import { Flight } from './models/Flight.js'

async function startServer() {
  await connectDatabase(env.mongoUri)
  console.log(`Connected to MongoDB at ${env.mongoUri}`)

  if (process.env.AUTO_SEED !== 'false') {
    const flightCount = await Flight.countDocuments()
    if (flightCount === 0) {
      await seedDatabase()
    }
  }

  const app = createApp()
  const httpServer = http.createServer(app)
  const socketManager = createSocketManager(httpServer, { corsOrigin: env.corsOrigin })
  app.set('socketManager', socketManager)

  httpServer.listen(env.port, '0.0.0.0', () => {
    console.log(`SKYWAY API & WebSocket server listening on http://localhost:${env.port}`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start SKYWAY server:', error)
  process.exit(1)
})
