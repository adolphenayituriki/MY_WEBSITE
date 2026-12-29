import { useState } from 'react'
import { useContent } from '../lib/content.jsx'
import { track } from '../lib/api.js'
import Reveal from './Reveal.jsx'
import SectionHead from './SectionHead.jsx'

// "Label: one, two" lines become labelled tags; every other line is a tick.
function parseDetails(details = []) {
  const points = details.filter((d) => !d.includes(': '))
  const groups = details
    .filter((d) => d.includes(': '))
    .map((d) => {
      const at = d.indexOf(': ')
      return { label: d.slice(0, at), items: d.slice(at + 2).split(', ') }
    })
  return { points, groups }
}

function ServicePanel({ service }) {
  const { projects, contact, labels, sections } = useContent()
  const hasForm = sections.some((s) => s.id === 'contact' && s.visible)
  const related = (service.projectIds || [])
    .map((id) => projects.find((p) => String(p.id) === String(id)))
    .filter((p) => p?.liveUrl)
  const { points, groups: allGroups } = parseDetails(service.details)
  // The linked project cards already cover this line
  const groups = related.length ? allGroups.filter((g) => g.label !== 'Recent projects') : allGroups

  return (
    <>
      <p className="map-lead">{service.short}</p>
      <div className="map-details">
        {points.length > 0 && (
          <ul className="map-points">
            {points.map((d) => <li key={d}><i className="fa-solid fa-check"></i>{d}</li>)}
          </ul>
        )}
        {groups.length > 0 && (
          <div className="map-groups">
            {groups.map((g) => (
              <div key={g.label}>
                <h4>{g.label}</h4>
                <ul className="proj-tags">
                  {g.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
      {related.length > 0 && (
        <div className="map-proof">
          <h4>{labels.serviceProjects}</h4>
          <ul>
            {related.map((p) => (
              <li key={p.id}>
                <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" onClick={() => track('project', p.id)}>
                  <img src={p.img} alt="" loading="lazy" decoding="async" />
                  <span>{p.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <a
        className="btn btn-gold"
        // An email link does nothing without an email app, so use the form when it is shown
        href={hasForm ? '#contact' : `mailto:${contact.email}?subject=${encodeURIComponent(service.title)}`}
        onClick={() => window.dispatchEvent(new CustomEvent('ask-service', { detail: service.title }))}
      >
        {labels.serviceButton} <i className="fa-solid fa-arrow-right"></i>
      </a>
    </>
  )
}

export default function Services({ section }) {
  const { services } = useContent()
  const [active, setActive] = useState(0)

  const select = (i, tab) => {
    setActive(i)
    // On phones the panel above closes, which can push this tab off screen
    requestAnimationFrame(() => {
      if (tab.getBoundingClientRect().top < 70) tab.scrollIntoView()
    })
  }

  return (
    <section id="services" className="sec">
      <div className="container">
        <SectionHead section={section} />
        <Reveal className="map" style={{ '--rows': services.length }}>
          {services.flatMap((s, i) => [
            <button
              key={`tab-${s.id}`}
              id={`svc-tab-${s.id}`}
              className="map-tab"
              style={{ '--row': i + 1 }}
              aria-expanded={i === active}
              aria-controls={`svc-panel-${s.id}`}
              onClick={(e) => select(i, e.currentTarget)}
            >
              <span className="map-node"><i className={`fas ${s.icon}`}></i></span>
              <span>{s.title}</span>
              <i className="fa-solid fa-chevron-down map-caret"></i>
            </button>,
            <div
              key={`panel-${s.id}`}
              id={`svc-panel-${s.id}`}
              className={`map-panel${i === active ? ' is-open' : ''}`}
              role="region"
              aria-labelledby={`svc-tab-${s.id}`}
            >
              <ServicePanel service={s} />
            </div>,
          ])}
        </Reveal>
      </div>
    </section>
  )
}
