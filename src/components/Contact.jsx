import { useEffect, useState } from 'react'
import { useContent } from '../lib/content.jsx'
import { api } from '../lib/api.js'
import { socialLinks, toTel } from '../lib/links.js'
import SectionHead from './SectionHead.jsx'

// Also sends the message to the owner's email, as the form always did.
// The inbox copy is already saved, so a failure here is not shown.
function emailCopy(address, fields) {
  fetch(`https://formsubmit.co/ajax/${encodeURIComponent(address)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(fields),
  }).catch(() => {})
}

function ContactForm({ contact }) {
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [subject, setSubject] = useState('')

  // A service's button fills in the subject, and reopens the form if one was already sent
  useEffect(() => {
    const onAsk = (e) => {
      setSubject(e.detail)
      setStatus((s) => (s === 'sent' ? 'idle' : s))
    }
    window.addEventListener('ask-service', onAsk)
    return () => window.removeEventListener('ask-service', onAsk)
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const { website, ...fields } = Object.fromEntries(new FormData(form))
    setStatus('sending')
    setError('')
    try {
      await api('/messages', { method: 'POST', body: { ...fields, website } })
      if (!website) emailCopy(contact.email, fields)
      setStatus('sent')
    } catch (err) {
      // Without a working backend, send the form by email the old way
      if (err.status === 0 || err.status >= 500) return form.submit()
      setStatus('idle')
      setError(err.message)
    }
  }

  if (status === 'sent') {
    return <p className="form-done" role="status"><i className="fa-solid fa-circle-check"></i> {contact.thanks}</p>
  }

  return (
    <form action={`https://formsubmit.co/${contact.email}`} method="POST" className="row g-3 text-start" onSubmit={submit}>
      <div className="col-md-6">
        <label htmlFor="name" className="form-label">Full Name</label>
        <input type="text" className="form-control" id="name" name="name" placeholder="Your name" autoComplete="name" maxLength="120" required />
      </div>
      <div className="col-md-6">
        <label htmlFor="email" className="form-label">Email Address</label>
        <input type="email" className="form-control" id="email" name="email" placeholder="your@email.com" autoComplete="email" maxLength="200" required />
      </div>
      <div className="col-12">
        <label htmlFor="subject" className="form-label">Subject</label>
        <input type="text" className="form-control" id="subject" name="subject" placeholder="What is this about?" maxLength="200" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div className="col-12">
        <label htmlFor="message" className="form-label">Message</label>
        <textarea className="form-control" id="message" name="message" rows="5" placeholder="Tell me about your project..." maxLength="5000" required></textarea>
      </div>
      <input type="text" name="website" className="form-trap" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <div className="col-12">
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn-submit" disabled={status === 'sending'}>
          <i className="fa-solid fa-paper-plane"></i> {status === 'sending' ? 'Sending…' : contact.formButton}
        </button>
      </div>
    </form>
  )
}

export default function Contact({ section }) {
  const { contact } = useContent()
  const rows = [
    ['Email', 'fa-envelope', contact.email, `mailto:${contact.email}`],
    ['Phone', 'fa-phone', contact.phone, toTel(contact.phone)],
    ['Location', 'fa-location-dot', contact.location],
    ['Response time', 'fa-clock', contact.responseTime],
  ].filter(([, , value]) => value)

  return (
    <section id="contact" className="sec">
      <div className="container">
        <SectionHead section={section} />
        <div className="contact-grid">
          <div className="contact-info">
            <h4>{contact.cardTitle}</h4>
            <p className="contact-info-text">{contact.cardText}</p>
            <ul className="contact-info-list">
              {rows.map(([label, icon, value, href]) => (
                <li key={label}>
                  <span className="contact-info-icon"><i className={`fa-solid ${icon}`}></i></span>
                  <div>
                    <strong>{label}</strong>
                    {href ? <a href={href}>{value}</a> : <span>{value}</span>}
                  </div>
                </li>
              ))}
            </ul>
            <div className="social-links">
              {socialLinks(contact).map((s) => (
                <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer" className="social-link" aria-label={s.key}>
                  <i className={s.icon}></i>
                </a>
              ))}
            </div>
          </div>
          <div className="contact-card">
            <ContactForm contact={contact} />
          </div>
        </div>
      </div>
    </section>
  )
}
