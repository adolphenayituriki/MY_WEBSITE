import crypto from 'node:crypto'
import express from 'express'
import { ObjectId } from 'mongodb'
import { getDb } from './db.js'
import { changePassword, checkPassword, endSession, hasSession, requireAdmin, startSession } from './auth.js'

const REQUIRED_ENV = ['MONGODB_URI', 'ADMIN_PASSWORD', 'SESSION_SECRET']
const CLOUDINARY_ENV = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
const KEEP_VERSIONS = 50

const missing = (names) => names.filter((name) => !process.env[name])
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const isContent = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const hostOf = (url) => url.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '')
const today = () => new Date().toISOString().slice(0, 10)

const app = express()
app.disable('x-powered-by')
app.use('/api', express.json({ limit: '2mb' }))

// Everything under /api is private and uncached unless a route says otherwise
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  // Refuse writes sent from another website. SITE_URL lists the website's own
  // addresses, for when the API runs on a different host.
  const { origin, host } = req.headers
  const own = [req.headers['x-forwarded-host'] || host, ...(process.env.SITE_URL || '').split(',').map(hostOf)]
  if (req.method !== 'GET' && origin && !own.includes(hostOf(origin))) {
    return res.status(403).json({ error: 'Request blocked.' })
  }
  next()
})

// Counts attempts per visitor. The address is hashed and removed when the window ends.
async function overLimit(req, name, limit, minutes) {
  const ip = req ? req.headers['x-real-ip'] || req.socket.remoteAddress || '' : 'everyone'
  const slot = Math.floor(Date.now() / (minutes * 60000))
  const id = crypto.createHmac('sha256', process.env.SESSION_SECRET).update(`${name}|${ip}|${slot}`).digest('hex')
  const entry = await (await getDb()).collection('rate_limits').findOneAndUpdate(
    { _id: id },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * minutes * 60000) } },
    { upsert: true, returnDocument: 'after' }
  )
  return entry.count > limit
}

/* ─── Public ─── */

app.get('/api/health', (req, res) => res.json({ ok: true }))

app.get('/api/content', async (req, res) => {
  if (!process.env.MONGODB_URI) return res.json({ content: null })
  const doc = await (await getDb()).collection('content').findOne({ _id: 'published' })
  // Vercel's edge may keep this for a few seconds; browsers always ask again
  res.set('Cache-Control', 'no-cache')
  res.set('CDN-Cache-Control', 'max-age=10, stale-while-revalidate=60')
  res.json({ content: doc?.content || null })
})

// Setup check, before anything below touches the database
app.use('/api', (req, res, next) => {
  const names = missing(REQUIRED_ENV)
  if (names.length === 0) return next()
  res.status(503).json({ error: 'The backend is not set up yet.', missing: names })
})

app.post('/api/messages', async (req, res) => {
  const body = req.body || {}
  // Hidden field that only bots fill in: accept quietly, store nothing
  if (body.website) return res.status(201).json({ ok: true })
  const message = {
    name: text(body.name, 120),
    email: text(body.email, 200),
    subject: text(body.subject, 200),
    message: text(body.message, 5000),
  }
  if (!message.name || !message.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(message.email)) {
    return res.status(400).json({ error: 'Please enter your name, a valid email address and a message.' })
  }
  if (await overLimit(req, 'message', 5, 60)) {
    return res.status(429).json({ error: 'You have sent several messages already. Please try again in an hour.' })
  }
  await (await getDb()).collection('messages').insertOne({ ...message, read: false, createdAt: new Date() })
  res.status(201).json({ ok: true })
})

app.post('/api/track', async (req, res) => {
  const { type, id } = req.body || {}
  const field = type === 'view' ? 'views' : type === 'project' && /^[\w-]{1,40}$/.test(String(id)) ? `projects.${id}` : null
  if (!field) return res.status(400).json({ error: 'Unknown event.' })
  if ((await hasSession(req)) || (await overLimit(req, 'track', 60, 10))) return res.status(204).end()
  await (await getDb()).collection('stats').updateOne({ _id: today() }, { $inc: { [field]: 1 } }, { upsert: true })
  res.status(204).end()
})

app.post('/api/login', async (req, res) => {
  // The second limit covers everyone together, since addresses can be faked
  if ((await overLimit(req, 'login', 8, 15)) || (await overLimit(null, 'login-all', 100, 15))) {
    return res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes.' })
  }
  const password = req.body?.password
  if (typeof password !== 'string' || password.length > 200 || !(await checkPassword(password))) {
    return res.status(401).json({ error: 'That password is not correct.' })
  }
  await startSession(res)
  res.json({ ok: true })
})

app.post('/api/logout', (req, res) => {
  endSession(res)
  res.json({ ok: true })
})

/* ─── Admin ─── */

const admin = express.Router()
admin.use(requireAdmin)
app.use('/api/admin', admin)

admin.get('/content', async (req, res) => {
  const db = await getDb()
  const [draft, published, unread] = await Promise.all([
    db.collection('content').findOne({ _id: 'draft' }),
    db.collection('content').findOne({ _id: 'published' }),
    db.collection('messages').countDocuments({ read: false }),
  ])
  const latest = draft || published
  res.json({
    content: latest?.content || null,
    rev: draft?.rev || 0,
    hasDraft: Boolean(draft?.pending),
    publishedAt: published?.updatedAt || null,
    unread,
    uploads: missing(CLOUDINARY_ENV).length === 0,
  })
})

// Saves the draft only if nobody else saved since this browser loaded it
async function saveDraft(db, content, rev, pending) {
  const next = { content, rev: rev + 1, pending, updatedAt: new Date() }
  if (rev === 0) {
    try {
      await db.collection('content').insertOne({ _id: 'draft', ...next })
      return true
    } catch (err) {
      if (err.code === 11000) return false
      throw err
    }
  }
  const result = await db.collection('content').updateOne({ _id: 'draft', rev }, { $set: next })
  return result.matchedCount === 1
}

const readSave = (body) => {
  const { content, rev } = body || {}
  return isContent(content) && Number.isInteger(rev) && rev >= 0 ? { content, rev } : null
}
const CONFLICT = 'This content was changed in another tab or device. Reload the page to get the latest version.'

admin.put('/draft', async (req, res) => {
  const save = readSave(req.body)
  if (!save) return res.status(400).json({ error: 'The content could not be read.' })
  if (!(await saveDraft(await getDb(), save.content, save.rev, true))) return res.status(409).json({ error: CONFLICT })
  res.json({ rev: save.rev + 1 })
})

admin.post('/publish', async (req, res) => {
  const save = readSave(req.body)
  if (!save) return res.status(400).json({ error: 'The content could not be read.' })
  const db = await getDb()
  if (!(await saveDraft(db, save.content, save.rev, false))) return res.status(409).json({ error: CONFLICT })
  const now = new Date()
  await db.collection('versions').insertOne({ content: save.content, note: text(req.body.note, 200), createdAt: now })
  await db.collection('content').updateOne(
    { _id: 'published' },
    { $set: { content: save.content, updatedAt: now } },
    { upsert: true }
  )
  const old = await db.collection('versions').find({}, { projection: { _id: 1 } }).sort({ createdAt: -1 }).skip(KEEP_VERSIONS).toArray()
  if (old.length) await db.collection('versions').deleteMany({ _id: { $in: old.map((v) => v._id) } })
  res.json({ rev: save.rev + 1, publishedAt: now })
})

admin.param('id', (req, res, next, id) => {
  if (!/^[a-f0-9]{24}$/.test(id)) return res.status(404).json({ error: 'Not found.' })
  req.docId = new ObjectId(id)
  next()
})

admin.get('/versions', async (req, res) => {
  const versions = await (await getDb()).collection('versions').find({}, { projection: { content: 0 } }).sort({ createdAt: -1 }).toArray()
  res.json({ versions })
})

admin.get('/versions/:id', async (req, res) => {
  const version = await (await getDb()).collection('versions').findOne({ _id: req.docId })
  if (!version) return res.status(404).json({ error: 'That version no longer exists.' })
  res.json({ content: version.content })
})

admin.get('/messages', async (req, res) => {
  const messages = await (await getDb()).collection('messages').find().sort({ createdAt: -1 }).limit(300).toArray()
  res.json({ messages })
})

admin.patch('/messages/:id', async (req, res) => {
  await (await getDb()).collection('messages').updateOne({ _id: req.docId }, { $set: { read: req.body?.read === true } })
  res.json({ ok: true })
})

admin.delete('/messages/:id', async (req, res) => {
  await (await getDb()).collection('messages').deleteOne({ _id: req.docId })
  res.json({ ok: true })
})

admin.get('/stats', async (req, res) => {
  const from = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10)
  const days = await (await getDb()).collection('stats').find({ _id: { $gte: from } }).sort({ _id: 1 }).toArray()
  res.json({ from, to: today(), days: days.map(({ _id, views = 0, projects = {} }) => ({ date: _id, views, projects })) })
})

// The browser sends the file straight to Cloudinary with this short-lived signature
admin.post('/upload-signature', (req, res) => {
  const names = missing(CLOUDINARY_ENV)
  if (names.length) return res.status(503).json({ error: 'Uploads are not set up yet.', missing: names })
  const params = { folder: 'portfolio', timestamp: Math.floor(Date.now() / 1000) }
  const signature = crypto
    .createHash('sha1')
    .update(`folder=${params.folder}&timestamp=${params.timestamp}${process.env.CLOUDINARY_API_SECRET}`)
    .digest('hex')
  res.json({ ...params, signature, apiKey: process.env.CLOUDINARY_API_KEY, cloudName: process.env.CLOUDINARY_CLOUD_NAME })
})

admin.post('/password', async (req, res) => {
  const { current, next } = req.body || {}
  if (typeof next !== 'string' || next.length < 10 || next.length > 200) {
    return res.status(400).json({ error: 'Use a new password of at least 10 characters.' })
  }
  if (await overLimit(req, 'password', 8, 15)) return res.status(429).json({ error: 'Too many attempts. Please wait 15 minutes.' })
  if (typeof current !== 'string' || !(await checkPassword(current))) {
    return res.status(400).json({ error: 'Your current password is not correct.' })
  }
  await changePassword(next)
  await startSession(res)
  res.json({ ok: true })
})

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.status === 413 ? 'The content is too large. Upload images instead of pasting them.' : 'The request could not be read.' })
  }
  console.error(err)
  res.status(500).json({ error: 'The server could not reach the database. Please try again.' })
})

export default app
