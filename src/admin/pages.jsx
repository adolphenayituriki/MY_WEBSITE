import { useEffect, useState } from 'react'

const when = (date) => new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

function useLoad(path, call) {
  const [state, setState] = useState({ data: null, error: '' })
  useEffect(() => {
    let live = true
    call(path)
      .then((data) => live && setState({ data, error: '' }))
      .catch((err) => live && setState({ data: null, error: err.message }))
    return () => { live = false }
  }, [path, call])
  return [state, setState]
}

const Pending = ({ error }) => <p className={error ? 'adm-error' : 'adm-help'} role={error ? 'alert' : 'status'}>{error || 'Loading…'}</p>

/* ─── Overview ─── */

// Rounds the top of the chart up to 4, 10, 20, 40, 100…
function chartTop(n) {
  let top = 4
  for (let i = 0; top < n; i++) top = [10, 20, 40][i % 3] * 10 ** Math.floor(i / 3)
  return top
}

function ViewsChart({ days }) {
  const [active, setActive] = useState(null)
  const top = chartTop(Math.max(...days.map((d) => d.views)))
  const shown = active === null ? null : days[active]

  return (
    <figure className="adm-chart">
      <figcaption>Visits per day</figcaption>
      <div className="adm-plot" onMouseLeave={() => setActive(null)}>
        {[1, 0.5].map((f) => <span key={f} className="adm-gridline" style={{ bottom: `${f * 100}%` }}>{top * f}</span>)}
        <div className="adm-bars">
          {days.map((d, i) => (
            <span key={d.date} className={active === i ? 'on' : ''} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)}>
              {d.views > 0 && <i style={{ height: `${(d.views / top) * 100}%` }}></i>}
            </span>
          ))}
        </div>
        {shown && (
          <p className="adm-tip" style={{ left: `${Math.min(90, Math.max(10, ((active + 0.5) / days.length) * 100))}%` }}>
            <strong>{shown.views}</strong> {shown.views === 1 ? 'visit' : 'visits'}<br />{day(shown.date)}
          </p>
        )}
      </div>
      <div className="adm-axis"><span>{day(days[0].date)}</span><span>{day(days[days.length - 1].date)}</span></div>
      <details>
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th>Day</th><th>Visits</th></tr></thead>
          <tbody>{days.filter((d) => d.views > 0).map((d) => <tr key={d.date}><td>{day(d.date)}</td><td>{d.views}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}

export function Overview({ call, content, unread, publishedAt, open }) {
  const [{ data, error }] = useLoad('/admin/stats', call)
  if (!data) return <Pending error={error} />

  const byDate = Object.fromEntries(data.days.map((d) => [d.date, d]))
  const days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(Date.parse(data.from) + i * 86400000).toISOString().slice(0, 10)
    return byDate[date] || { date, views: 0, projects: {} }
  })
  const total = days.reduce((sum, d) => sum + d.views, 0)
  const ranked = content.projects
    .map((p) => ({ id: p.id, title: p.title, count: days.reduce((sum, d) => sum + (d.projects[p.id] || 0), 0) }))
    .filter((p) => p.count)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  return (
    <>
      <div className="adm-tiles">
        <div><span>Visits, last 30 days</span><strong>{total}</strong></div>
        <button type="button" onClick={() => open('messages')}><span>Unread messages</span><strong>{unread}</strong></button>
        <div><span>Last published</span><strong className="is-text">{publishedAt ? when(publishedAt) : 'Not yet'}</strong></div>
      </div>
      <div className="adm-card">
        {total > 0
          ? <ViewsChart days={days} />
          : <><h3>Visits per day</h3><p className="adm-help">Visits appear here as people open your website. Your own visits are not counted while you are signed in.</p></>}
      </div>
      <div className="adm-card">
        <h3>Most opened projects</h3>
        {ranked.length === 0 && <p className="adm-help">No project has been opened in the last 30 days.</p>}
        <ul className="adm-rank">
          {ranked.map((p) => (
            <li key={p.id}><span>{p.title}</span><i><b style={{ width: `${(p.count / ranked[0].count) * 100}%` }}></b></i><strong>{p.count}</strong></li>
          ))}
        </ul>
      </div>
    </>
  )
}

/* ─── Messages ─── */

export function Messages({ call, setUnread }) {
  const [{ data, error }, setState] = useLoad('/admin/messages', call)
  const [openId, setOpenId] = useState(null)
  const [problem, setProblem] = useState('')
  if (!data) return <Pending error={error} />
  const { messages } = data

  const apply = async (request, next) => {
    setProblem('')
    try {
      await request
      setState({ data: { messages: next }, error: '' })
      setUnread(next.filter((m) => !m.read).length)
    } catch (err) {
      setProblem(err.message)
    }
  }
  const setRead = (m, read) => apply(
    call(`/admin/messages/${m._id}`, { method: 'PATCH', body: { read } }),
    messages.map((x) => (x._id === m._id ? { ...x, read } : x))
  )
  const remove = (m) => {
    if (!window.confirm(`Delete the message from ${m.name}? This cannot be undone.`)) return
    apply(call(`/admin/messages/${m._id}`, { method: 'DELETE' }), messages.filter((x) => x._id !== m._id))
  }
  const toggle = (m) => {
    const opening = openId !== m._id
    setOpenId(opening ? m._id : null)
    if (opening && !m.read) setRead(m, true)
  }

  if (messages.length === 0) return <p className="adm-help">No messages yet. Anything sent through the contact form will appear here.</p>
  return (
    <>
      {problem && <p className="adm-error" role="alert">{problem}</p>}
      <ul className="adm-mail">
        {messages.map((m) => (
          <li key={m._id} className={m.read ? '' : 'is-new'}>
            <button type="button" aria-expanded={openId === m._id} onClick={() => toggle(m)}>
              <strong>{m.name}{!m.read && <span className="adm-badge">New</span>}</strong>
              <span>{m.subject || m.message}</span>
              <time dateTime={m.createdAt}>{when(m.createdAt)}</time>
            </button>
            {openId === m._id && (
              <div>
                <p className="adm-help">{m.email}</p>
                <p className="adm-mail-text">{m.message}</p>
                <div className="adm-row">
                  <a className="adm-btn is-main" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'your message'}`)}`}><i className="fa-solid fa-reply"></i> Reply by email</a>
                  <button type="button" className="adm-btn" onClick={() => { setRead(m, false); setOpenId(null) }}>Mark as unread</button>
                  <button type="button" className="adm-btn is-danger" onClick={() => remove(m)}>Delete</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

/* ─── History ─── */

export function History({ call, restore }) {
  const [{ data, error }] = useLoad('/admin/versions', call)
  const [problem, setProblem] = useState('')
  if (!data) return <Pending error={error} />

  const load = async (v) => {
    setProblem('')
    try {
      const { content } = await call(`/admin/versions/${v._id}`)
      restore(content, `Version from ${when(v.createdAt)} loaded. Publish to make it live.`)
    } catch (err) {
      setProblem(err.message)
    }
  }

  if (data.versions.length === 0) return <p className="adm-help">Each time you publish, a copy is kept here so you can go back to it.</p>
  return (
    <>
      {problem && <p className="adm-error" role="alert">{problem}</p>}
      <ul className="adm-history">
        {data.versions.map((v, i) => (
          <li key={v._id}>
            <div><strong>{when(v.createdAt)}</strong>{i === 0 && <span className="adm-badge">Live now</span>}{v.note && <p>{v.note}</p>}</div>
            <button type="button" className="adm-btn" onClick={() => load(v)}>Load into editor</button>
          </li>
        ))}
      </ul>
    </>
  )
}

/* ─── Settings ─── */

export function Settings({ call, getContent, importContent }) {
  const [status, setStatus] = useState({ error: '', done: '' })
  const [fileError, setFileError] = useState('')

  const change = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const { current, next, repeat } = Object.fromEntries(new FormData(form))
    if (next !== repeat) return setStatus({ error: 'The two new passwords do not match.', done: '' })
    try {
      await call('/admin/password', { method: 'POST', body: { current, next } })
      form.reset()
      setStatus({ error: '', done: 'Password changed. Other devices have been signed out.' })
    } catch (err) {
      setStatus({ error: err.message, done: '' })
    }
  }

  const download = () => {
    const href = URL.createObjectURL(new Blob([JSON.stringify(getContent(), null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href, download: `website-content-${new Date().toISOString().slice(0, 10)}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  const read = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      importContent(JSON.parse(await file.text()))
      setFileError('')
    } catch {
      setFileError('This file is not a website backup.')
    }
  }

  return (
    <>
      <form className="adm-card" onSubmit={change}>
        <h3>Change password</h3>
        <div className="adm-fields">
          <div className="adm-field is-wide"><label className="adm-label" htmlFor="pw-now">Current password</label><input id="pw-now" name="current" type="password" autoComplete="current-password" required /></div>
          <div className="adm-field"><label className="adm-label" htmlFor="pw-new">New password</label><input id="pw-new" name="next" type="password" autoComplete="new-password" minLength="10" required /><p className="adm-help">At least 10 characters.</p></div>
          <div className="adm-field"><label className="adm-label" htmlFor="pw-again">Repeat new password</label><input id="pw-again" name="repeat" type="password" autoComplete="new-password" minLength="10" required /></div>
        </div>
        {status.error && <p className="adm-error" role="alert">{status.error}</p>}
        {status.done && <p className="adm-done" role="status">{status.done}</p>}
        <button className="adm-btn is-main">Change password</button>
      </form>
      <div className="adm-card">
        <h3>Backup</h3>
        <p className="adm-help">Download all website text and links as one file, or load a file you saved before. Photos and PDFs are not inside the file.</p>
        <div className="adm-row">
          <button type="button" className="adm-btn" onClick={download}><i className="fa-solid fa-download"></i> Download backup</button>
          <label className="adm-btn"><i className="fa-solid fa-upload"></i> Load backup<input type="file" accept="application/json,.json" onChange={read} /></label>
        </div>
        {fileError && <p className="adm-error" role="alert">{fileError}</p>}
      </div>
    </>
  )
}
