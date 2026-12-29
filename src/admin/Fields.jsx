import { createContext, useContext, useId, useState } from 'react'
import { api } from '../lib/api.js'
import { blank } from './schema.js'

// { content, update(path, value), uploads }
export const EditorContext = createContext(null)

const MAX_FILE = 10 * 1024 * 1024
// Saved number, label, lowest number that counts as this level
const levels = [[95, 'Expert', 90], [80, 'Advanced', 75], [65, 'Intermediate', 60], [40, 'Basic', 0]]
const icons = 'laptop-code code server database globe mobile-screen display sitemap diagram-project gears screwdriver-wrench wrench wand-magic-sparkles rocket bolt lightbulb chart-line chart-pie bullhorn store cart-shopping calendar-check clipboard-list file file-lines folder-open user users user-tie address-book handshake heart brain book graduation-cap chalkboard-user school language trophy award certificate star briefcase building house location-dot envelope phone comments camera images video music palette pen link circle-info shield-halved lock'.split(' ')

async function upload(file) {
  if (file.size > MAX_FILE) throw new Error('This file is over 10 MB. Please make it smaller first.')
  const s = await api('/admin/upload-signature', { method: 'POST' })
  const form = new FormData()
  form.append('file', file)
  form.append('api_key', s.apiKey)
  form.append('timestamp', s.timestamp)
  form.append('signature', s.signature)
  form.append('folder', s.folder)
  const res = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/auto/upload`, { method: 'POST', body: form })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.secure_url) throw new Error(data?.error?.message || 'The upload did not finish. Please try again.')
  // Images are served in the best format and quality for each visitor
  return file.type.startsWith('image/') ? data.secure_url.replace('/upload/', '/upload/f_auto,q_auto/') : data.secure_url
}

function FileField({ id, field, value, onChange }) {
  const { uploads } = useContext(EditorContext)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isImage = field.type === 'image'

  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    try {
      onChange(await upload(file))
    } catch (err) {
      setError(err.message)
    }
    setBusy(false)
  }

  return (
    <div className="adm-file">
      {isImage && value && <img src={value} alt="" />}
      <div>
        <input id={id} type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Upload a file or paste a link" />
        <div className="adm-row">
          <label className={`adm-btn${uploads && !busy ? '' : ' is-off'}`}>
            <i className="fa-solid fa-upload"></i> {busy ? 'Uploading…' : isImage ? 'Upload photo' : 'Upload PDF'}
            <input type="file" accept={isImage ? 'image/*' : 'application/pdf'} onChange={pick} disabled={!uploads || busy} />
          </label>
          {!isImage && value && <a href={value} target="_blank" rel="noopener noreferrer">Open current file</a>}
        </div>
        {!uploads && <p className="adm-help">Uploads start working once the Cloudinary keys are added.</p>}
        {error && <p className="adm-error" role="alert">{error}</p>}
      </div>
    </div>
  )
}

function IconField({ id, value, onChange }) {
  return (
    <>
      <div className="adm-row adm-icon">
        <span><i className={`fa-solid ${value || 'fa-minus'}`}></i></span>
        <input id={id} type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="fa-star" />
      </div>
      <details>
        <summary>Choose an icon</summary>
        <div className="adm-icon-grid">
          {icons.map((name) => (
            <button type="button" key={name} title={name} aria-label={name} aria-pressed={value === `fa-${name}`} onClick={() => onChange(`fa-${name}`)}>
              <i className={`fa-solid fa-${name}`}></i>
            </button>
          ))}
        </div>
      </details>
    </>
  )
}

function ProjectPicker({ value, onChange }) {
  const { content } = useContext(EditorContext)
  const chosen = (value || []).map(String)
  const toggle = (id) => onChange(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])
  return (
    <div className="adm-checks">
      {content.projects.map((p) => (
        <label key={p.id}>
          <input type="checkbox" checked={chosen.includes(String(p.id))} onChange={() => toggle(String(p.id))} /> {p.title || 'Untitled project'}
        </label>
      ))}
    </div>
  )
}

function Field({ field, value, path }) {
  const { content, update } = useContext(EditorContext)
  const id = useId()
  const onChange = (v) => update(path, v)
  const typed = { id, value: value ?? '', onChange: (e) => onChange(e.target.value) }

  if (field.type === 'heading') return <div className="adm-sub"><h3>{field.label}</h3><p className="adm-help">{field.help}</p></div>
  if (field.type === 'list') return <div className="adm-sub"><h3>{field.label}</h3><List list={field} items={value || []} path={path} /></div>
  if (field.type === 'group') return <div className="adm-sub"><h3>{field.label}</h3><Fields fields={field.fields} value={value || {}} path={path} /></div>
  if (field.type === 'toggle') {
    return <label className="adm-toggle"><input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /> {field.label}</label>
  }

  let input
  if (field.type === 'textarea') {
    input = <textarea {...typed} rows={field.rows || 4} />
  } else if (field.type === 'lines') {
    const list = value || []
    input = <textarea {...typed} rows={field.rows || Math.min(9, list.length + 2)} value={list.join('\n')} onChange={(e) => onChange(e.target.value ? e.target.value.split('\n') : [])} />
  } else if (field.type === 'select') {
    input = <select {...typed}>{field.options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>
  } else if (field.type === 'level') {
    const current = levels.find(([, , min]) => value >= min) || levels[3]
    input = <select {...typed} value={current[0]} onChange={(e) => onChange(Number(e.target.value))}>{levels.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>
  } else if (field.type === 'image' || field.type === 'pdf') {
    input = <FileField id={id} field={field} value={value} onChange={onChange} />
  } else if (field.type === 'icon') {
    input = <IconField id={id} value={value} onChange={onChange} />
  } else if (field.type === 'projects') {
    input = <ProjectPicker value={value} onChange={onChange} />
  } else if (field.type === 'url') {
    const complete = () => {
      const v = (value || '').trim()
      if (v && !/^(https?:|mailto:|tel:|\/|#)/i.test(v)) onChange(`https://${v}`)
    }
    input = <input {...typed} type="text" inputMode="url" onBlur={complete} placeholder="https://" />
  } else if (field.suggest) {
    const used = [...new Set(content[path[0]].map((item) => item[field.key]).filter(Boolean))]
    input = <><input {...typed} type="text" list={`${id}-used`} /><datalist id={`${id}-used`}>{used.map((s) => <option key={s} value={s} />)}</datalist></>
  } else {
    input = <input {...typed} type="text" />
  }

  const half = ['text', 'select', 'level', 'url'].includes(field.type)
  const Label = field.type === 'projects' ? 'span' : 'label'
  return (
    <div className={`adm-field${half ? '' : ' is-wide'}`}>
      <Label className="adm-label" htmlFor={Label === 'label' ? id : undefined}>{field.label}</Label>
      {input}
      {(field.help || field.type === 'lines') && <p className="adm-help">{field.help || 'One per line.'}</p>}
    </div>
  )
}

export function Fields({ fields, value, path }) {
  return (
    <div className="adm-fields">
      {fields.map((f) => <Field key={f.key || f.label} field={f} value={value[f.key]} path={[...path, f.key]} />)}
    </div>
  )
}

export function List({ list, items, path }) {
  const { update } = useContext(EditorContext)
  const [openId, setOpenId] = useState(null)
  const nameOf = (item) => list.name(item) || `Untitled ${list.item}`

  const move = (id, dir) => update(path, (old) => {
    const i = old.findIndex((x) => x.id === id)
    const next = [...old]
    ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
    return next
  })
  const add = () => {
    const item = blank(list.fields)
    update(path, (old = []) => (list.addFirst ? [item, ...old] : [...old, item]))
    setOpenId(item.id)
  }
  const remove = (item) => {
    if (window.confirm(`Remove "${nameOf(item)}"?`)) update(path, (old) => old.filter((x) => x.id !== item.id))
  }

  return (
    <div className="adm-list">
      {items.length === 0 && <p className="adm-help">Nothing here yet.</p>}
      {!list.fixed && list.addFirst && <button type="button" className="adm-btn" onClick={add}><i className="fa-solid fa-plus"></i> Add {list.item}</button>}
      <ol>
        {items.map((item, i) => {
          const open = openId === item.id
          const name = nameOf(item)
          const badge = list.badge?.(item)
          return (
            <li key={item.id} className={open ? 'is-open' : ''}>
              <div className="adm-item">
                <button type="button" className="adm-item-main" aria-expanded={open} onClick={() => setOpenId(open ? null : item.id)}>
                  {list.image && (item[list.image] ? <img src={item[list.image]} alt="" loading="lazy" /> : <span className="adm-noimg"></span>)}
                  <span className="adm-item-name">{name}</span>
                  {badge && <span className="adm-badge">{badge}</span>}
                  <i className="fa-solid fa-chevron-down"></i>
                </button>
                <button type="button" aria-label={`Move ${name} up`} title="Move up" disabled={i === 0} onClick={() => move(item.id, -1)}><i className="fa-solid fa-arrow-up"></i></button>
                <button type="button" aria-label={`Move ${name} down`} title="Move down" disabled={i === items.length - 1} onClick={() => move(item.id, 1)}><i className="fa-solid fa-arrow-down"></i></button>
                {!list.fixed && <button type="button" aria-label={`Remove ${name}`} title="Remove" onClick={() => remove(item)}><i className="fa-solid fa-trash"></i></button>}
              </div>
              {open && <Fields fields={list.fields} value={item} path={[...path, item.id]} />}
            </li>
          )
        })}
      </ol>
      {!list.fixed && !list.addFirst && <button type="button" className="adm-btn" onClick={add}><i className="fa-solid fa-plus"></i> Add {list.item}</button>}
    </div>
  )
}
