import { MongoClient } from 'mongodb'

// The connection is kept between requests, also across warm serverless calls.
let connecting = null

async function connect() {
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 25000, maxPoolSize: 5 })
  await client.connect()
  const db = client.db(process.env.MONGODB_DB || 'portfolio')
  await Promise.all([
    db.collection('rate_limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('messages').createIndex({ createdAt: -1 }),
    db.collection('versions').createIndex({ createdAt: -1 }),
  ])
  return { client, db }
}

export async function getDb() {
  connecting ||= connect().catch((err) => {
    connecting = null
    throw err
  })
  return (await connecting).db
}

export async function closeDb() {
  if (!connecting) return
  const { client } = await connecting
  connecting = null
  await client.close()
}
