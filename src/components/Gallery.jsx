import { useEffect, useState } from 'react'
import { useContent } from '../lib/content.jsx'
import { withTransition } from '../lib/motion.js'
import Modal from './Modal.jsx'
import Reveal from './Reveal.jsx'
import SectionHead from './SectionHead.jsx'

// Tiles that take more than one cell, chosen per photo count so the
// four-column mosaic closes without gaps. Other counts use an even grid.
const mosaics = {
  2: { 0: 'big', 1: 'big' },
  4: { 0: 'big', 3: 'wide' },
  6: { 0: 'big', 1: 'wide', 2: 'wide', 3: 'wide' },
  12: { 0: 'big', 11: 'wide' },
}

export default function Gallery({ section }) {
  const images = useContent().gallery.filter((img) => img.src)
  const [category, setCategory] = useState('All')
  const [openIdx, setOpenIdx] = useState(null)

  const categories = ['All', ...new Set(images.map((img) => img.category).filter(Boolean))]
  const visible = category === 'All' ? images : images.filter((img) => img.category === category)
  const total = visible.length
  const isOpen = openIdx !== null
  const current = isOpen ? visible[openIdx] : null

  const step = (dir) => setOpenIdx((i) => (i + dir + total) % total)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') setOpenIdx((i) => (i - 1 + total) % total)
      if (e.key === 'ArrowRight') setOpenIdx((i) => (i + 1) % total)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, total])

  const filter = (
    <div className="seg" role="group" aria-label="Filter photos">
      {categories.map((c) => (
        <button key={c} aria-pressed={c === category} onClick={() => withTransition(() => setCategory(c))}>
          {c}
        </button>
      ))}
    </div>
  )

  return (
    <section id="gallery" className="sec">
      <div className="container">
        <SectionHead section={section} aside={filter} />

        <div className="mosaic">
          {visible.map((img, i) => (
            <Reveal
              key={img.id}
              className={`tile ${mosaics[total]?.[i] || ''}`}
              delay={(i % 4) * 50}
              style={{ viewTransitionName: `photo-${img.id}` }}
            >
              <button onClick={() => setOpenIdx(i)} aria-label={`View ${img.caption}`}>
                <img src={img.src} alt="" loading="lazy" decoding="async" />
                <span>{img.caption}</span>
              </button>
            </Reveal>
          ))}
        </div>
      </div>

      {current && (
        <Modal onClose={() => setOpenIdx(null)} label={current.caption} wide>
          <div className="viewer">
            <img key={current.src} src={current.src} alt={current.caption} />
            {total > 1 && (
              <>
                <button className="viewer-nav prev" onClick={() => step(-1)} aria-label="Previous photo">
                  <i className="fa-solid fa-chevron-left"></i>
                </button>
                <button className="viewer-nav next" onClick={() => step(1)} aria-label="Next photo">
                  <i className="fa-solid fa-chevron-right"></i>
                </button>
              </>
            )}
          </div>
          <div className="dlg-body">
            <p className="proj-cat">{current.category}, {openIdx + 1} of {total}</p>
            <h3>{current.caption}</h3>
            <p>{current.description}</p>
          </div>
        </Modal>
      )}
    </section>
  )
}
