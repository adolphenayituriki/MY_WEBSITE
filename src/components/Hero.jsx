import { useState, useEffect } from 'react'
import { useContent } from '../lib/content.jsx'
import { socialLinks } from '../lib/links.js'
import { prefersReducedMotion } from '../lib/motion.js'

// Keep in step with --slide-time in site.css
const SLIDE_INTERVAL = 5000
const GROUP = 4

function Showcase({ slides }) {
  const [{ idx, prev }, setSlide] = useState({ idx: 0, prev: null })
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [hovered, setHovered] = useState(false)
  const running = playing && !hovered

  const show = (next) => setSlide((s) => (s.idx === next ? s : { idx: next, prev: s.idx }))

  useEffect(() => {
    // Fetch the next photo early so the cross-fade never shows an empty frame
    const next = (idx + 1) % slides.length
    new Image().src = slides[next].src
    if (!running || slides.length < 2) return
    const id = setTimeout(() => show(next), SLIDE_INTERVAL)
    return () => clearTimeout(id)
  }, [running, idx, slides])

  const groupStart = Math.floor(idx / GROUP) * GROUP
  const active = slides[idx]
  const layers = prev === null ? [idx] : [prev, idx]

  return (
    <div
      className={`showcase${running ? '' : ' is-paused'}`}
      role="group"
      aria-roledescription="carousel"
      aria-label="Photos from talks, training and hackathons"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <figure className="showcase-stage">
        {layers.map((i) => (
          <img
            key={i}
            src={slides[i].src}
            alt={i === idx ? [active.title, active.meta].filter(Boolean).join(', ') : ''}
            className={i === idx ? 'is-active' : ''}
            decoding="async"
          />
        ))}
        <figcaption key={`caption-${idx}`}>
          <strong>{active.title}</strong>
          <span>{active.meta}</span>
        </figcaption>
        <button
          className="showcase-toggle"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
        >
          <i className={`fa-solid ${playing ? 'fa-pause' : 'fa-play'}`}></i>
        </button>
      </figure>
      <div className="showcase-strip">
        {slides.slice(groupStart, groupStart + GROUP).map((s, i) => {
          const n = groupStart + i
          return (
            <button
              key={s.id}
              className={n === idx ? 'is-active' : ''}
              onClick={() => show(n)}
              aria-label={`Show photo ${n + 1} of ${slides.length}: ${s.title}`}
              aria-current={n === idx}
            >
              <img src={s.src} alt="" decoding="async" />
              {n === idx && <span className="showcase-bar"></span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Hero() {
  const { hero, contact, sections } = useContent()
  const slides = (hero.slides || []).filter((s) => s.src)
  const shows = (id) => sections.some((s) => s.id === id && s.visible)

  return (
    <header id="home" className="intro">
      {hero.bgImage && <img className="intro-bg" src={hero.bgImage} alt="" fetchPriority="high" />}
      <div className="container intro-grid">
        <div className="intro-text">
          <p className="intro-place"><i className="fa-solid fa-location-dot"></i> {contact.location}</p>
          <h1>{hero.firstName} <span>{hero.lastName}</span></h1>
          <p className="intro-tagline">{hero.tagline}</p>
          <p className="intro-lede">{hero.intro}</p>
          <ul className="intro-roles">
            {hero.badges.map((badge) => <li key={badge}>{badge}</li>)}
          </ul>
          <div className="intro-actions">
            {hero.primaryButton && shows('projects') && (
              <a href="#projects" className="btn btn-gold">{hero.primaryButton} <i className="fa-solid fa-arrow-down"></i></a>
            )}
            {hero.secondaryButton && shows('cv') && (
              <a href="#cv" className="btn btn-ghost-light">{hero.secondaryButton}</a>
            )}
          </div>
          <div className="intro-socials">
            {socialLinks(contact).map(({ key, icon, href }) => (
              <a key={key} href={href} target="_blank" rel="noopener noreferrer" aria-label={key}>
                <i className={icon}></i>
              </a>
            ))}
          </div>
        </div>
        {slides.length > 0 && <Showcase key={slides.length} slides={slides} />}
      </div>
    </header>
  )
}
