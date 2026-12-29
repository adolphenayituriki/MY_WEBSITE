import Reveal from './Reveal.jsx'

export default function SectionHead({ section, aside }) {
  return (
    <Reveal className="sec-head">
      <div>
        <h2>{section.title}</h2>
        {section.intro && <p>{section.intro}</p>}
      </div>
      {aside}
    </Reveal>
  )
}
