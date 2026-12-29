import { useEffect, useRef, useState } from 'react'
import { useContent } from '../lib/content.jsx'
import { prefersReducedMotion } from '../lib/motion.js'

function CountUp({ to }) {
  const ref = useRef(null)
  const [value, setValue] = useState(() => (prefersReducedMotion() ? to : 0))

  useEffect(() => {
    if (prefersReducedMotion()) return
    let frame
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now) => {
        const t = Math.min(Math.max((now - start) / 900, 0), 1)
        setValue(Math.round(to * (1 - (1 - t) ** 3)))
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    })
    io.observe(ref.current)
    return () => {
      io.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [to])

  return <span ref={ref}>{value}</span>
}

// "{projects}" and "{certifications}" in a fact count the real lists
export default function Facts() {
  const content = useContent()
  const fill = (value) => value.replace(/\{(projects|certifications)\}/g, (_, list) => content[list].length)

  return (
    <div className="facts">
      <dl className="container facts-row" style={{ '--facts': content.facts.length }}>
        {content.facts.map((fact) => {
          const value = fill(fact.value || '')
          const number = value.match(/^\d+/)?.[0]
          return (
            <div key={fact.id}>
              <dt>{fact.label}</dt>
              <dd>{number && <CountUp to={Number(number)} />}{value.slice(number?.length || 0)}</dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
