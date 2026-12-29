import { useEffect, useRef } from 'react'

// Fades its content in the first time it scrolls into view.
// The "shown" flag lives on the DOM node so re-renders never reset it.
export default function Reveal({ as: Tag = 'div', delay = 0, style, children, ...rest }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        el.dataset.shown = ''
        io.disconnect()
      },
      { rootMargin: '0px 0px -8% 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <Tag ref={ref} data-reveal="" style={{ ...style, '--reveal-delay': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  )
}
