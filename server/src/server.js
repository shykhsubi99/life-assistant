import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'

const port = Number(process.env.PORT) || 5000
const mongoUri = process.env.MONGODB_URI?.trim()

mongoose.connection.on('error', (error) => {
  console.error(`MongoDB connection error (${error.name || 'Error'}).`)
})

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected.')
})

async function startServer() {
  if (!mongoUri) {
    throw new Error('MONGODB_URI_MISSING')
  }
  if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error('MONGODB_URI_INVALID_SCHEME')
  }

  await mongoose.connect(mongoUri)
  console.log('MongoDB connected.')

  app.listen(port, () => {
    console.log(`Life Assistant API listening on port ${port}`)
  })
}

startServer().catch((error) => {
  const message =
    error.message === 'MONGODB_URI_MISSING'
      ? 'MONGODB_URI is not set in server/.env.'
      : error.message === 'MONGODB_URI_INVALID_SCHEME'
        ? 'MONGODB_URI must start with mongodb:// or mongodb+srv://.'
        : `MongoDB connection failed (${error.name || 'Error'}). Check Atlas network access and database-user permissions.`

  console.error(message)
  process.exitCode = 1
})
