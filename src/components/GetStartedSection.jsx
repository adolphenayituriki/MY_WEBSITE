import { useContent } from '../lib/content.jsx'
import Reveal from './Reveal.jsx'
import SectionHead from './SectionHead.jsx'

export default function GetStartedSection({ section }) {
  const { platforms } = useContent()

  return (
    <section id="get-started" className="sec">
      <div className="container">
        <SectionHead section={section} />
        <Reveal as="ul" className="launch">
          {platforms.map((p) => (
            <li key={p.id}>
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                <i className={`fa-solid ${p.icon || 'fa-link'}`}></i>
                <strong>{p.title}</strong>
                <span className="launch-desc">{p.desc}</span>
                <span className="link-arrow">{p.button} <i className="fa-solid fa-arrow-right"></i></span>
              </a>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
