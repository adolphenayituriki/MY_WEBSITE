import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import defaults from '../data.json'
import { api } from '../lib/api.js'
import { withDefaults } from '../lib/content.jsx'
import { EditorContext, Fields, List } from './Fields.jsx'
import { History, Messages, Overview, Settings } from './pages.jsx'
import { addIds, clean, groups, setIn } from './schema.js'
import './admin.css'

const tools = [
  { id: 'overview', title: 'Overview', icon: 'fa-chart-simple' },
  { id: 'messages', title: 'Messages', icon: 'fa-inbox' },
  { id: 'history', title: 'History', icon: 'fa-clock-rotate-left', help: 'The last 50 published versions of your website.' },
  { id: 'settings', title: 'Settings', icon: 'fa-gear' },
]
const pages = [...tools, ...groups]
const pageFromHash = () => pages.find((p) => p.id === window.location.hash.slice(1))?.id || 'overview'
const forEditing = (content) => addIds(withDefaults(content))

const sectionFields = groups[0].list.fields.filter((f) => ['visible', 'title', 'intro'].includes(f.key))
// Key facts shows no heading on the page, and About has no text under its heading
const unusedFields = { facts: ['title', 'intro'], about: ['intro'] }

function SetupNeeded({ missing }) {
  return (
    <main className="adm-gate">
      <div>
        <h1>Finish the setup</h1>
        <p>The dashboard needs these settings before it can start:</p>
        <ul>{missing.map((name) => <li key={name}><code>{name}</code></li>)}</ul>
        <p>Add them in Vercel under Settings, Environment Variables, then redeploy. The steps are in docs/BACKEND_SETUP.md. Your website keeps working in the meantime.</p>
      </div>
    </main>
  )
}

function Login({ onDone, again }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const password = new FormData(e.currentTarget).get('password')
    setBusy(true)
    setError('')
    try {
      await api('/login', { method: 'POST', body: { password } })
      await onDone()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <main className={`adm-gate${again ? ' is-over' : ''}`}>
      <form onSubmit={submit}>
        <h1>{again ? 'Sign in again' : 'Website dashboard'}</h1>
        <p>{again ? 'Your session ended. Your unsaved changes are still here.' : 'Sign in to edit your website.'}</p>
        <label className="adm-label" htmlFor="adm-password">Password</label>
        <input id="adm-password" name="password" type="password" autoComplete="current-password" autoFocus required />
        {error && <p className="adm-error" role="alert">{error}</p>}
        <button className="adm-btn is-main" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {!again && <a href="/">Back to the website</a>}
      </form>
    </main>
  )
}

export default function AdminApp() {
  const [phase, setPhase] = useState('loading') // loading | setup | login | ready | error
  const [missing, setMissing] = useState([])
  const [content, setContent] = useState(null)
  const [saved, setSaved] = useState(null) // the content object as last saved
  const [meta, setMeta] = useState({ rev: 0, hasDraft: false, publishedAt: null, uploads: false })
  const [unread, setUnread] = useState(0)
  const [page, setPage] = useState(pageFromHash)
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState(null) // { text, error }
  const latest = useRef(null)
  useEffect(() => { latest.current = content }, [content])

  const dirty = content !== saved

  const load = useCallback(async () => {
    try {
      const res = await api('/admin/content')
      const next = forEditing(res.content)
      setContent(next)
      setSaved(next)
      setMeta({ rev: res.rev, hasDraft: res.hasDraft, publishedAt: res.publishedAt, uploads: res.uploads })
      setUnread(res.unread)
      setPhase('ready')
    } catch (err) {
      if (err.status === 401) setPhase('login')
      else if (err.missing) {
        setMissing(err.missing)
        setPhase('setup')
      } else {
        setNote({ text: err.message, error: true })
        setPhase('error')
      }
    }
  }, [])

  useEffect(() => {
    document.title = 'Website dashboard'
    document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex')
    const onHash = () => { setPage(pageFromHash()); setNote(null); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onHash)
    load()
    return () => window.removeEventListener('hashchange', onHash)
  }, [load])

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // A session that ends mid-edit opens the sign-in box over the page
  const call = useCallback(async (path, options) => {
    try {
      return await api(path, options)
    } catch (err) {
      if (err.status === 401) setPhase('login')
      throw err
    }
  }, [])

  const update = useCallback((path, value) => setContent((c) => setIn(c, path, value)), [])
  const editor = useMemo(() => ({ content, update, uploads: meta.uploads }), [content, update, meta.uploads])

  const send = async (publishing, message = '') => {
    const sending = content
    setBusy(publishing ? 'publish' : 'save')
    setNote(null)
    try {
      const body = { content: clean(sending), rev: meta.rev, note: message }
      const res = await call(publishing ? '/admin/publish' : '/admin/draft', { method: publishing ? 'POST' : 'PUT', body })
      setSaved(sending)
      setMeta((m) => ({ ...m, rev: res.rev, hasDraft: !publishing, publishedAt: res.publishedAt || m.publishedAt }))
      const later = latest.current !== sending ? ' The edits you made just now are not included yet.' : ''
      setNote({ text: (publishing ? 'Published. Visitors see it within about a minute.' : 'Draft saved. Visitors do not see it yet.') + later })
      return true
    } catch (err) {
      setNote({ text: err.message, error: true })
      return false
    } finally {
      setBusy('')
    }
  }

  const publish = () => {
    const message = window.prompt('Publish to your website? You can add a short note for the history (optional).', '')
    if (message !== null) send(true, message)
  }

  const preview = async () => {
    // Opened first, because browsers block windows opened after a wait
    const tab = window.open('', 'site-preview')
    if (dirty && !(await send(false))) return tab?.close()
    if (tab) tab.location.href = '/?preview'
  }

  const signOut = async () => {
    if (dirty && !window.confirm('You have unsaved changes. Sign out without saving them?')) return
    try {
      await api('/logout', { method: 'POST' })
    } catch (err) {
      return setNote({ text: err.message, error: true })
    }
    setContent(null)
    setSaved(null)
    setNote(null)
    setPhase('login')
  }

  const restore = (old, text) => {
    setContent(forEditing(old))
    setNote({ text })
  }
  const importContent = (data) => {
    const kind = (v) => (Array.isArray(v) ? 'list' : typeof v)
    if (!data?.site || Object.keys(defaults).some((k) => data[k] !== undefined && kind(data[k]) !== kind(defaults[k]))) throw new Error('Not a backup')
    restore(data, 'Backup loaded. Publish to make it live.')
  }

  const open = (id) => { window.location.hash = id }

  if (phase === 'loading') return <main className="adm-gate"><p role="status">Loading…</p></main>
  if (phase === 'setup') return <SetupNeeded missing={missing} />
  if (phase === 'error') {
    return <main className="adm-gate"><div><h1>The dashboard could not load</h1><p>{note?.text}</p><button className="adm-btn is-main" onClick={load}>Try again</button></div></main>
  }
  if (!content) return <Login onDone={load} />

  const current = pages.find((p) => p.id === page)
  const section = current.section && content.sections.find((s) => s.id === current.section)
  const pending = dirty || meta.hasDraft
  const status = dirty ? 'Unsaved changes' : meta.hasDraft ? 'Draft saved, not published' : meta.publishedAt ? 'Everything is published' : 'Not published yet'
  const link = (p) => (
    <a key={p.id} href={`#${p.id}`} aria-current={p.id === page ? 'page' : undefined}>
      <i className={`fa-solid ${p.icon}`}></i> {p.title}
      {p.id === 'messages' && unread > 0 && <b>{unread}</b>}
    </a>
  )

  return (
    <EditorContext.Provider value={editor}>
      <div className="adm" inert={phase === 'login'}>
        <nav className="adm-side" aria-label="Dashboard">
          <p className="adm-brand">{content.site.brandMain}<span>Website dashboard</span></p>
          {tools.map(link)}
          <h2>Website content</h2>
          {groups.map(link)}
        </nav>
        <div className="adm-main">
          <header className="adm-top">
            <select className="adm-jump" aria-label="Go to" value={page} onChange={(e) => open(e.target.value)}>
              {pages.map((p) => <option key={p.id} value={p.id}>{p.title}{p.id === 'messages' && unread ? ` (${unread} new)` : ''}</option>)}
            </select>
            <p className={`adm-status${pending ? ' is-pending' : ''}`}>{status}</p>
            <div className="adm-row">
              <button type="button" className="adm-btn is-plain" onClick={signOut}>Sign out</button>
              <button type="button" className="adm-btn" onClick={preview} disabled={Boolean(busy)}>Preview</button>
              <button type="button" className="adm-btn" onClick={() => send(false)} disabled={!dirty || Boolean(busy)}>{busy === 'save' ? 'Saving…' : 'Save draft'}</button>
              <button type="button" className="adm-btn is-main" onClick={publish} disabled={(!pending && Boolean(meta.publishedAt)) || Boolean(busy)}>{busy === 'publish' ? 'Publishing…' : 'Publish'}</button>
            </div>
          </header>
          {note && (
            <p className={`adm-note${note.error ? ' is-error' : ''}`} role={note.error ? 'alert' : 'status'}>
              {note.text}<button type="button" onClick={() => setNote(null)} aria-label="Close message"><i className="fa-solid fa-xmark"></i></button>
            </p>
          )}
          <main className="adm-page" key={page}>
            <h1>{current.title}</h1>
            {current.help && <p className="adm-help adm-lead">{current.help}</p>}

            {page === 'overview' && <Overview call={call} content={content} unread={unread} publishedAt={meta.publishedAt} open={open} />}
            {page === 'messages' && <Messages call={call} setUnread={setUnread} />}
            {page === 'history' && <History call={call} restore={restore} />}
            {page === 'settings' && <Settings call={call} getContent={() => clean(content)} importContent={importContent} />}

            {section && (
              <div className="adm-card">
                <Fields value={section} path={['sections', section.id]} fields={sectionFields.filter((f) => !unusedFields[section.id]?.includes(f.key))} />
              </div>
            )}
            {current.list && <List list={current.list} items={content[page]} path={[page]} />}
            {current.fields && <div className="adm-card"><Fields fields={current.fields} value={content[page]} path={[page]} /></div>}
          </main>
        </div>
      </div>
      {phase === 'login' && <Login again onDone={() => { setNote(null); setPhase('ready') }} />}
    </EditorContext.Provider>
  )
}
