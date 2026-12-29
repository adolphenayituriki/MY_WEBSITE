import { useContent } from '../lib/content.jsx'
import Reveal from './Reveal.jsx'
import SectionHead from './SectionHead.jsx'

const levels = [
  { min: 90, label: 'Expert', bars: 4 },
  { min: 75, label: 'Advanced', bars: 3 },
  { min: 60, label: 'Intermediate', bars: 2 },
  { min: 0, label: 'Basic', bars: 1 },
]

const levelOf = (value) => levels.find((l) => value >= l.min) || levels.at(-1)

function Level({ value }) {
  const { label, bars } = levelOf(value)
  return (
    <span className="skill-lvl">
      {label}
      <span className="skill-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => <i key={n} className={n <= bars ? 'on' : ''}></i>)}
      </span>
    </span>
  )
}

export default function Skills({ section }) {
  const { skills: categories } = useContent()

  return (
    <section id="skills" className="sec">
      <div className="container">
        <SectionHead section={section} />
        <div className="skill-cols">
          {categories.map((cat, i) => (
            <Reveal className="skill-col" key={cat.id} delay={i * 90}>
              <h3>{cat.title}</h3>
              <ul>
                {(cat.skills || []).map((skill) => (
                  <li key={skill.name}>
                    <span>{skill.name}</span>
                    <Level value={skill.level} />
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
