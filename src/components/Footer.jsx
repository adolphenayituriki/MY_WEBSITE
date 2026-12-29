import { useContent } from '../lib/content.jsx'
import { socialLinks, toTel } from '../lib/links.js'

export default function Footer() {
  const { site, contact, sections } = useContent()
  const links = sections.filter((s) => s.visible && s.menu !== 'none')

  return (
    <footer className="foot">
      <div className="foot-flag" aria-hidden="true"></div>
      <div className="foot-grid">
        <div>
          <h2>{site.footerName}</h2>
          <p>{site.footerText}</p>
          <div className="foot-social">
            {socialLinks(contact).map((s) => (
              <a key={s.key} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.key}>
                <i className={s.icon}></i>
              </a>
            ))}
          </div>
        </div>
        <nav aria-label="Footer">
          <h3>Explore</h3>
          <ul className="foot-links">
            {links.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
          </ul>
        </nav>
        <div>
          <h3>Contact</h3>
          <ul>
            <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
            {contact.phone && <li><a href={toTel(contact.phone)}>{contact.phone}</a></li>}
            <li>{contact.location}</li>
          </ul>
        </div>
      </div>
      <p className="foot-end">&copy; {new Date().getFullYear()} {site.copyright}</p>
    </footer>
  )
}
