import { useState, useEffect, useRef } from 'react'
import { useContent } from '../lib/content.jsx'

export default function Navbar() {
  const { site, sections } = useContent()
  const [scrolled, setScrolled] = useState(false)
  const [collapsed, setCollapsed] = useState(true)
  const [active, setActive] = useState('home')
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  const [aboutOpen, setAboutOpen] = useState(false)
  const progressRef = useRef(null)

  const visible = sections.filter((s) => s.visible)
  const grouped = visible.filter((s) => s.menu === 'about')
  // The About group sits where its first section is on the page
  const items = [{ id: 'home', label: 'Home' }]
  for (const s of visible) {
    if (s.menu === 'top') items.push({ id: s.id, label: s.menuLabel || s.title })
    else if (s === grouped[0]) items.push({ id: 'about-group', label: 'About', children: grouped })
  }
  const ids = ['home', ...visible.map((s) => s.id)].join(',')
  const groupedIds = grouped.map((s) => s.id).join(',')

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 60)
      const max = document.documentElement.scrollHeight - window.innerHeight
      progressRef.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`
      const passed = ids.split(',').filter((id) => document.getElementById(id)?.getBoundingClientRect().top <= 120)
      const current = passed[passed.length - 1]
      if (current) setActive(groupedIds.split(',').includes(current) ? 'about-group' : current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [ids, groupedIds])

  const go = (id) => (e) => {
    e.preventDefault()
    setCollapsed(true)
    setAboutOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <nav className={`navbar navbar-expand-lg navbar-light custom-nav fixed-top${scrolled ? ' scrolled' : ''}`}>
      <div className="container">
        <a className="navbar-brand" href="#home" onClick={go('home')}>
          <span className="brand-flag"><span></span><span></span><span></span></span>
          <span className="brand-text">
            <span className="brand-main">{site.brandMain}<span className="brand-dot"><span></span><span></span><span></span></span></span>
            <span className="brand-sub">{site.brandSub}</span>
          </span>
        </a>
        <div className="d-flex align-items-center gap-2 nav-tools">
          <button
            className="theme-toggle"
            onClick={() => setDark(!dark)}
            aria-label="Toggle theme"
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <i className={`fa-solid ${dark ? 'fa-sun' : 'fa-moon'}`}></i>
          </button>
          <button
            className="navbar-toggler"
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-controls="navbarNav"
            aria-expanded={!collapsed}
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon">
              <span className="toggler-bar"></span>
            </span>
          </button>
        </div>
        <div className={`collapse navbar-collapse${!collapsed ? ' show' : ''}`} id="navbarNav">
          <ul className="navbar-nav ms-auto">
            {items.map((item) => item.children ? (
              <li
                key={item.id}
                className={`nav-item dropdown${aboutOpen ? ' show' : ''}`}
                onMouseEnter={() => setAboutOpen(true)}
                onMouseLeave={() => setAboutOpen(false)}
                onFocus={() => setAboutOpen(true)}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAboutOpen(false) }}
              >
                <a
                  className={`nav-link dropdown-toggle${active === item.id ? ' active' : ''}`}
                  href={`#${item.children[0].id}`}
                  onClick={(e) => { e.preventDefault(); setAboutOpen(!aboutOpen) }}
                  id="aboutDropdown"
                  role="button"
                  aria-expanded={aboutOpen}
                >
                  {item.label}
                </a>
                <ul className={`dropdown-menu${aboutOpen ? ' show' : ''}`} aria-labelledby="aboutDropdown">
                  {item.children.map((s) => (
                    <li key={s.id}>
                      <a className="dropdown-item" href={`#${s.id}`} onClick={go(s.id)}>
                        <i className={`fa-solid ${s.icon || 'fa-circle'}`}></i>{s.menuLabel || s.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            ) : (
              <li className="nav-item" key={item.id}>
                <a className={`nav-link${active === item.id ? ' active' : ''}`} href={`#${item.id}`} onClick={go(item.id)}>
                  {item.label}
                </a>
              </li>
            ))}
            {site.menuButton && visible.some((s) => s.id === 'contact') && (
              <li className="nav-item nav-cta-item">
                <a className="nav-cta" href="#contact" onClick={go('contact')}>
                  <i className="fa-solid fa-paper-plane"></i> {site.menuButton}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <span className="nav-progress" ref={progressRef} aria-hidden="true"></span>
    </nav>
  )
}
