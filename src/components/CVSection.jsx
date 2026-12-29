import { useState } from 'react'
import { useContent } from '../lib/content.jsx'
import { toDownload } from '../lib/links.js'
import Modal from './Modal.jsx'
import Reveal from './Reveal.jsx'
import SectionHead from './SectionHead.jsx'

const typeIcons = { work: 'fa-briefcase', education: 'fa-graduation-cap', award: 'fa-trophy' }

function FullCV({ cv }) {
  const contact = [cv.contact.email, cv.contact.phone, cv.contact.location, cv.contact.website, cv.contact.github]

  return (
    <div className="dlg-body full-cv">
      <header>
        {cv.image && <img src={cv.image} alt="" />}
        <div>
          <h3>{cv.name}</h3>
          <p>{cv.role}</p>
          <ul>{contact.filter(Boolean).map((c) => <li key={c}>{c}</li>)}</ul>
        </div>
      </header>
      {(cv.sections || []).map((s) => (
        <section key={s.id}>
          <h4>{s.icon && <i className={`fa-solid ${s.icon}`}></i>} {s.title}</h4>
          {s.text && <p>{s.text}</p>}
          {(s.items || []).map((item) => (
            <div className="full-cv-item" key={item.id}>
              <p><strong>{item.title}</strong>{item.meta && <span>{item.meta}</span>}</p>
              {item.text && <p>{item.text}</p>}
              {item.url && (
                <a href={item.url} target="_blank" rel="noopener noreferrer">{item.url.replace(/^https?:\/\/|\/$/g, '')}</a>
              )}
              {item.points?.length > 0 && <ul className="ticks">{item.points.map((p) => <li key={p}>{p}</li>)}</ul>}
            </div>
          ))}
        </section>
      ))}
      {cv.declaration && <p className="full-cv-end">{cv.declaration}<br /><em>{cv.signature}</em></p>}
    </div>
  )
}

export default function CVSection({ section }) {
  const { cv, experience, labels } = useContent()
  const [open, setOpen] = useState(false)

  return (
    <section id="cv" className="sec">
      <div className="container">
        <SectionHead section={section} />
        <div className="exp">
          <ol className="line">
            {experience.map((e) => (
              <Reveal as="li" key={e.id}>
                <span className="line-dot"><i className={`fa-solid ${typeIcons[e.type] || 'fa-star'}`}></i></span>
                <p className="line-when">{e.period}</p>
                <h3>{e.title}</h3>
                <p className="line-org">{e.org}</p>
                {e.points?.length > 0 && (
                  <ul className="ticks">
                    {e.points.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                )}
              </Reveal>
            ))}
          </ol>
          <aside className="resume">
            {cv.image && <img src={cv.image} alt="" loading="lazy" decoding="async" />}
            <h3>{cv.name}</h3>
            <p>{cv.role}</p>
            {cv.pdfUrl && (
              <a href={toDownload(cv.pdfUrl)} download className="btn btn-gold">
                <i className="fa-solid fa-download"></i> {labels.downloadCv}
              </a>
            )}
            <button className="btn btn-line" onClick={() => setOpen(true)}>{labels.readCv}</button>
            {cv.pdfUrl && (
              <a href={cv.pdfUrl} target="_blank" rel="noopener noreferrer" className="link-arrow">
                {labels.openPdf} <i className="fa-solid fa-arrow-up-right-from-square"></i>
              </a>
            )}
          </aside>
        </div>
      </div>

      {open && <Modal onClose={() => setOpen(false)} label={`CV of ${cv.name}`} wide><FullCV cv={cv} /></Modal>}
    </section>
  )
}
