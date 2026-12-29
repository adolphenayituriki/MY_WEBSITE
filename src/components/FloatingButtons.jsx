import { useState, useEffect } from 'react'
import { useContent } from '../lib/content.jsx'

export default function FloatingButtons() {
  const { site } = useContent()
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  return (
    <>
      <a className="admin-icon" href="/admin" title="Dashboard" aria-label="Website dashboard">
        <i className="fa-solid fa-screwdriver-wrench"></i>
      </a>
      {site.whatsapp && <a
        className="whatsapp-float"
        href={`https://wa.me/${site.whatsapp.replace(/\D/g, '')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
      >
        <i className="fa-brands fa-whatsapp"></i>
      </a>}
      <button className={`back-to-top${showTop ? ' show' : ''}`} onClick={scrollToTop} aria-label="Back to top">
        <i className="fa-solid fa-arrow-up"></i>
      </button>
    </>
  )
}
