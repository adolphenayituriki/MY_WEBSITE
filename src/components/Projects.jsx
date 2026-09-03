import { useState } from 'react'
import { getData } from '../admin/dataStore.js'

const tagColors = [
  { background: 'rgba(var(--primary-rgb),0.08)', color: 'var(--primary)' },
  { background: 'rgba(var(--primary-rgb),0.08)', color: 'var(--primary)' },
  { background: 'rgba(var(--primary-rgb),0.08)', color: 'var(--primary)' },
  { background: 'rgba(var(--primary-rgb),0.08)', color: 'var(--primary)' },
  { background: 'rgba(var(--primary-rgb),0.08)', color: 'var(--primary)' },
  { background: 'rgba(var(--primary-rgb),0.08)', color: 'var(--primary)' },
]

export default function Projects() {
  const { projects } = getData()
  const [activeCategory, setActiveCategory] = useState('All')
  const [sortBy, setSortBy] = useState('default')
  const [selectedProject, setSelectedProject] = useState(null)

  let filtered = activeCategory === 'All'
    ? [...projects]
    : projects.filter((p) => (p.category || 'Web Apps') === activeCategory)

  if (sortBy === 'az') {
    filtered.sort((a, b) => a.title.localeCompare(b.title))
  } else if (sortBy === 'za') {
    filtered.sort((a, b) => b.title.localeCompare(a.title))
  }

  return (
    <section id="projects" className="text-center">
      <div className="container">
        <h2 className="section-title">Projects</h2>
        <p className="section-subtitle">
          Projects that showcase my skills in web development, system design, and creative solutions
        </p>
        <div className="projects-toolbar">
          <div className="projects-toolbar-item">
            <label htmlFor="project-category"><i className="fa-solid fa-layer-group"></i> Category</label>
            <select id="project-category" value={activeCategory} onChange={(e) => setActiveCategory(e.target.value)}>
              <option value="All">All Projects</option>
              <option value="Websites">Websites</option>
              <option value="Web Apps">Web Apps</option>
              <option value="Systems">Systems</option>
            </select>
          </div>
          <div className="projects-toolbar-item">
            <label htmlFor="project-sort"><i className="fa-solid fa-arrow-down-wide-short"></i> Sort</label>
            <select id="project-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="default">Default</option>
              <option value="az">A – Z</option>
              <option value="za">Z – A</option>
            </select>
          </div>
        </div>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-5 mt-3">
          {filtered.map((p, i) => (
            <div className="col" key={p.id || i}>
              <div className="card h-100">
                <div className="card-img-wrapper">
                  <span className="project-index">{String(i + 1).padStart(2, '0')}</span>
                  <img src={p.img} className="card-img-top" alt={p.title} loading="lazy" decoding="async" />
                  <div className="card-img-overlay" onClick={() => setSelectedProject(p)} role="button">
                    <div className="project-overlay-content">
                      <span className="project-overlay-category">{p.category}</span>
                      <h5 className="project-overlay-title">{p.title}</h5>
                      <p className="project-overlay-desc">{p.desc}</p>
                      <div className="project-overlay-tags">
                        {(p.tags || []).map((tag, j) => (
                          <span className="project-overlay-tag" key={j}>{tag}</span>
                        ))}
                      </div>
                      <span className="project-view-label">
                        <i className="fa-solid fa-eye"></i> View Project
                      </span>
                    </div>
                  </div>
                </div>
                <div className="card-body">
                  <h5 className="card-title">{p.title}</h5>
                  <p className="project-desc">{p.desc}</p>
                  <div className="project-tags">
                    {(p.tags || []).map((tag, j) => (
                      <span className="project-tag" key={j} style={tagColors[j % tagColors.length]}>{tag}</span>
                    ))}
                  </div>
                  <div className="project-actions">
                    {p.liveUrl && (
                      <a className="btn-project btn-project-primary" target="_blank" rel="noopener noreferrer" href={p.liveUrl}>
                        <i className="fa-solid fa-up-right-from-square"></i> Live
                      </a>
                    )}
                    {p.githubUrl && (
                      <a className="btn-project btn-project-outline" target="_blank" rel="noopener noreferrer" href={p.githubUrl}>
                        <i className="fab fa-github"></i> Code
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedProject && (
        <div className="project-modal-backdrop" onClick={() => setSelectedProject(null)}>
          <div className="project-modal" onClick={(e) => e.stopPropagation()}>
            <button className="project-modal-close" onClick={() => setSelectedProject(null)}>
              <i className="fa-solid fa-xmark"></i>
            </button>
            <div className="project-modal-img">
              <img src={selectedProject.img} alt={selectedProject.title} />
            </div>
            <div className="project-modal-body">
              <span className="project-modal-category">{selectedProject.category}</span>
              <h3 className="project-modal-title">{selectedProject.title}</h3>
              <p className="project-modal-desc">{selectedProject.desc}</p>
              {selectedProject.details && selectedProject.details.length > 0 && (
                <ul className="project-modal-details">
                  {selectedProject.details.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              )}
              <div className="project-modal-tags">
                {(selectedProject.tags || []).map((tag, j) => (
                  <span className="project-modal-tag" key={j}>{tag}</span>
                ))}
              </div>
              <div className="project-modal-actions">
                {selectedProject.liveUrl && (
                  <a className="btn-project btn-project-primary" target="_blank" rel="noopener noreferrer" href={selectedProject.liveUrl}>
                    <i className="fa-solid fa-up-right-from-square"></i> Live Demo
                  </a>
                )}
                {selectedProject.githubUrl && (
                  <a className="btn-project btn-project-outline" target="_blank" rel="noopener noreferrer" href={selectedProject.githubUrl}>
                    <i className="fab fa-github"></i> Source Code
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
