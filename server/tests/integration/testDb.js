import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'

let memoryServer = null

export async function connectTestDb() {
  process.env.NODE_ENV = 'test'

  const externalUri = process.env.TEST_MONGO_URI
  if (externalUri) {
    await mongoose.connect(externalUri)
    return
  }

  memoryServer = await MongoMemoryServer.create()
  await mongoose.connect(memoryServer.getUri())
}

export async function clearTestDb() {
  const collections = mongoose.connection.collections
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({})
  }
}

export async function closeTestDb() {
  await mongoose.disconnect()
  if (memoryServer) {
    await memoryServer.stop()
    memoryServer = null
  }
}
