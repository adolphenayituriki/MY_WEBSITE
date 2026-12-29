import { useState } from 'react'
import { useContent } from '../lib/content.jsx'
import { track } from '../lib/api.js'
import { withTransition } from '../lib/motion.js'
import Modal from './Modal.jsx'
import Reveal from './Reveal.jsx'
import SectionHead from './SectionHead.jsx'

const categoryOf = (p) => p.category || 'Web Apps'

function ProjectLinks({ project }) {
  const { labels } = useContent()
  return (
    <div className="proj-links">
      {project.liveUrl && (
        <a className="btn btn-ink" target="_blank" rel="noopener noreferrer" href={project.liveUrl} onClick={() => track('project', project.id)}>
          {labels.visitSite} <i className="fa-solid fa-arrow-up-right-from-square"></i>
        </a>
      )}
      {project.githubUrl && (
        <a className="btn btn-line" target="_blank" rel="noopener noreferrer" href={project.githubUrl}>
          <i className="fa-brands fa-github"></i> {labels.viewCode}
        </a>
      )}
    </div>
  )
}

function Tags({ tags }) {
  return (
    <ul className="proj-tags">
      {(tags || []).map((t) => <li key={t}>{t}</li>)}
    </ul>
  )
}

export default function Projects({ section }) {
  const { projects } = useContent()
  const [category, setCategory] = useState('All')
  const [sortBy, setSortBy] = useState('default')
  const [selected, setSelected] = useState(null)

  const categories = ['All', ...new Set(projects.map(categoryOf))]
  const count = (c) => (c === 'All' ? projects.length : projects.filter((p) => categoryOf(p) === c).length)

  const visible = projects.filter((p) => category === 'All' || categoryOf(p) === category)
  if (sortBy === 'az') visible.sort((a, b) => a.title.localeCompare(b.title))
  if (sortBy === 'za') visible.sort((a, b) => b.title.localeCompare(a.title))

  const hasFeature = category === 'All' && sortBy === 'default'

  const openProject = (p) => {
    setSelected(p)
    track('project', p.id)
  }

  const changeSort = (e) => {
    const next = e.target.value
    withTransition(() => setSortBy(next))
  }

  return (
    <section id="projects" className="sec">
      <div className="container">
        <SectionHead section={section} />

        <div className="proj-bar">
          <div className="seg" role="group" aria-label="Filter projects by category">
            {categories.map((c) => (
              <button key={c} aria-pressed={c === category} onClick={() => withTransition(() => setCategory(c))}>
                {c} <span>{count(c)}</span>
              </button>
            ))}
          </div>
          <label className="proj-sort">
            Sort
            <select value={sortBy} onChange={changeSort}>
              <option value="default">Featured first</option>
              <option value="az">Name, A to Z</option>
              <option value="za">Name, Z to A</option>
            </select>
          </label>
        </div>

        <div className="proj-grid">
          {visible.map((p, i) => (
            <Reveal
              as="article"
              key={p.id || p.title}
              className={`proj${hasFeature && i === 0 ? ' proj-feature' : ''}`}
              delay={(i % 3) * 70}
              style={{ viewTransitionName: p.id ? `proj-${p.id}` : undefined }}
            >
              <div className="proj-shot">
                {p.img && <img src={p.img} alt="" loading="lazy" decoding="async" />}
              </div>
              <div className="proj-body">
                <p className="proj-cat">{categoryOf(p)}</p>
                <h3>
                  <button onClick={() => openProject(p)}>{p.title}</button>
                </h3>
                <p className="proj-desc">{p.desc}</p>
                <Tags tags={p.tags} />
                <ProjectLinks project={p} />
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {selected && (
        <Modal onClose={() => setSelected(null)} label={selected.title}>
          {selected.img && <img className="dlg-shot" src={selected.img} alt={selected.title} />}
          <div className="dlg-body">
            <p className="proj-cat">{categoryOf(selected)}</p>
            <h3>{selected.title}</h3>
            <p>{selected.desc}</p>
            {selected.details?.length > 0 && (
              <ul className="ticks">
                {selected.details.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            )}
            <Tags tags={selected.tags} />
            <ProjectLinks project={selected} />
          </div>
        </Modal>
      )}
    </section>
  )
}
