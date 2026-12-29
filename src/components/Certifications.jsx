import { useState } from 'react'
import { useContent } from '../lib/content.jsx'
import { toDownload } from '../lib/links.js'
import Modal from './Modal.jsx'
import Reveal from './Reveal.jsx'
import SectionHead from './SectionHead.jsx'

export default function Certifications({ section }) {
  const { certifications: certs } = useContent()
  const [open, setOpen] = useState(null)

  return (
    <section id="certifications" className="sec">
      <div className="container">
        <SectionHead section={section} />
        <div className="cert-grid">
          {certs.map((c, i) => (
            <Reveal as="article" className="cert" key={c.id || i} delay={(i % 3) * 70}>
              {c.img ? (
                <button className="cert-img" onClick={() => setOpen(c)} aria-label={`Open ${c.label}`}>
                  <img src={c.img} alt="" loading="lazy" decoding="async" />
                </button>
              ) : (
                <div className="cert-img cert-noimg"><i className="fa-solid fa-award"></i></div>
              )}
              <div className="cert-foot">
                <h3>{c.label}</h3>
                {c.viewUrl && (
                  <a href={toDownload(c.viewUrl)} download aria-label={`Download ${c.label}`} title="Download">
                    <i className="fa-solid fa-download"></i>
                  </a>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {open && (
        <Modal onClose={() => setOpen(null)} label={open.label} wide>
          <div className="dlg-body cert-view">
            <h3>{open.label}</h3>
            <img src={open.img} alt={`Certificate: ${open.label}`} />
            {open.viewUrl && (
              <div className="proj-links">
                <a className="btn btn-ink" href={open.viewUrl} target="_blank" rel="noopener noreferrer">
                  Open PDF <i className="fa-solid fa-arrow-up-right-from-square"></i>
                </a>
                <a className="btn btn-line" href={toDownload(open.viewUrl)} download>
                  <i className="fa-solid fa-download"></i> Download
                </a>
              </div>
            )}
          </div>
        </Modal>
      )}
    </section>
  )
}
