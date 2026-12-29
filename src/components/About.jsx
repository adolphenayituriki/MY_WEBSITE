import { useContent } from '../lib/content.jsx'
import Reveal from './Reveal.jsx'

export default function About({ section }) {
  const { about } = useContent()

  return (
    <section id="about" className="sec">
      <div className="container bio">
        <Reveal className="bio-photo">
          <img src={about.image} alt={about.name} loading="lazy" decoding="async" />
        </Reveal>
        <Reveal className="bio-text" delay={100}>
          <h2>{section.title}</h2>
          {about.paragraphs.map((p, i) => (
            <p key={i} className={i === 0 ? 'bio-lead' : 'bio-para'}>{p}</p>
          ))}
          <ul className="chips">
            {about.highlights.map((h) => <li key={h}>{h}</li>)}
          </ul>
          <a href="#contact" className="btn btn-ink">{about.button} <i className="fa-solid fa-arrow-right"></i></a>
        </Reveal>
      </div>
    </section>
  )
}
