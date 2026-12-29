import { useEffect } from 'react'
import { useContent } from '../lib/content.jsx'
import { track } from '../lib/api.js'
import Hero from '../components/Hero.jsx'
import Facts from '../components/Facts.jsx'
import Services from '../components/Services.jsx'
import Projects from '../components/Projects.jsx'
import CVSection from '../components/CVSection.jsx'
import About from '../components/About.jsx'
import Skills from '../components/Skills.jsx'
import Certifications from '../components/Certifications.jsx'
import Gallery from '../components/Gallery.jsx'
import GetStartedSection from '../components/GetStartedSection.jsx'
import Contact from '../components/Contact.jsx'

const components = {
  facts: Facts,
  services: Services,
  projects: Projects,
  about: About,
  cv: CVSection,
  skills: Skills,
  certifications: Certifications,
  gallery: Gallery,
  'get-started': GetStartedSection,
  contact: Contact,
}

export default function HomePage() {
  const { sections } = useContent()

  useEffect(() => {
    track('view')
    // The sections appear after the content loads, so follow a #link now
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
  }, [])

  return (
    <main>
      <Hero />
      {sections.filter((s) => s.visible && components[s.id]).map((section) => {
        const Section = components[section.id]
        return <Section key={section.id} section={section} />
      })}
    </main>
  )
}
