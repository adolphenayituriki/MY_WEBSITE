import crypto from 'node:crypto'
import { promisify } from 'node:util'
import jwt from 'jsonwebtoken'
import { getDb } from './db.js'

const scrypt = promisify(crypto.scrypt)
const COOKIE = 'admin_session'
const SESSION_DAYS = 7

const sha256 = (value) => crypto.createHash('sha256').update(value).digest()

async function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const key = await scrypt(password, salt, 64)
  return `${salt.toString('hex')}:${key.toString('hex')}`
}

async function matchesHash(password, stored) {
  const [salt, key] = stored.split(':').map((part) => Buffer.from(part, 'hex'))
  return crypto.timingSafeEqual(await scrypt(password, salt, 64), key)
}

const readAccount = async () => (await getDb()).collection('settings').findOne({ _id: 'admin' })

// ADMIN_PASSWORD works until a password is chosen in the dashboard.
export async function checkPassword(password) {
  const account = await readAccount()
  if (account?.passwordHash) return matchesHash(password, account.passwordHash)
  return crypto.timingSafeEqual(sha256(password), sha256(process.env.ADMIN_PASSWORD))
}

// Raising the version signs out every other browser.
export async function changePassword(password) {
  const db = await getDb()
  await db.collection('settings').updateOne(
    { _id: 'admin' },
    { $set: { passwordHash: await hashPassword(password) }, $inc: { sessionVersion: 1 } },
    { upsert: true }
  )
}

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/api',
})

export async function startSession(res) {
  const account = await readAccount()
  const token = jwt.sign({ role: 'admin', v: account?.sessionVersion || 0 }, process.env.SESSION_SECRET, {
    algorithm: 'HS256',
    expiresIn: `${SESSION_DAYS}d`,
  })
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: SESSION_DAYS * 86400000 })
}

export const endSession = (res) => res.clearCookie(COOKIE, cookieOptions())

export async function hasSession(req) {
  const token = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1]
  if (!token) return false
  let claims
  try {
    claims = jwt.verify(token, process.env.SESSION_SECRET, { algorithms: ['HS256'] })
  } catch {
    return false
  }
  const account = await readAccount()
  return claims.role === 'admin' && claims.v === (account?.sessionVersion || 0)
}

export async function requireAdmin(req, res, next) {
  if (await hasSession(req)) return next()
  res.status(401).json({ error: 'Please sign in again.' })
}
