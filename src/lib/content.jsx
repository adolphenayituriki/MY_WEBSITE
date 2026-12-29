import { createContext, useContext, useEffect, useState } from 'react'
import defaults from '../data.json'
import { api } from './api.js'

const CACHE_KEY = 'site_content_v3'
const FIRST_LOAD_LIMIT = 2500

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// Published content over the bundled defaults, so fields added to the site
// later still have a value. Lists are always taken whole.
export function withDefaults(content) {
  if (!content) return defaults
  const merged = { ...defaults }
  for (const key of Object.keys(defaults)) {
    if (content[key] === undefined) continue
    merged[key] = isObject(defaults[key]) ? { ...defaults[key], ...content[key] } : content[key]
  }
  // A section added to the code after the last publish still appears
  const known = new Set(merged.sections.map((s) => s.id))
  merged.sections = [...merged.sections, ...defaults.sections.filter((s) => !known.has(s.id))]
  return merged
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY))
  } catch {
    return null
  }
}

function writeCache(content) {
  try {
    if (content) localStorage.setItem(CACHE_KEY, JSON.stringify(content))
    else localStorage.removeItem(CACHE_KEY)
  } catch {
    // Storage full or blocked: the site works without the cache
  }
}

const ContentContext = createContext(defaults)
export const useContent = () => useContext(ContentContext)

// Returning visitors see their cached copy at once while the latest loads.
// First-time visitors wait briefly for it, then fall back to the bundled copy.
export function ContentProvider({ children }) {
  const preview = new URLSearchParams(window.location.search).has('preview')
  const [content, setContent] = useState(() => {
    const cached = preview ? null : readCache()
    return cached ? withDefaults(cached) : null
  })
  const [previewError, setPreviewError] = useState('')

  useEffect(() => {
    let live = true
    const fallback = setTimeout(() => live && setContent((c) => c || defaults), FIRST_LOAD_LIMIT)
    api(preview ? '/admin/content' : '/content')
      .then((res) => {
        if (!live) return
        if (!preview) writeCache(res.content)
        setContent(withDefaults(res.content))
      })
      .catch((err) => {
        if (!live) return
        if (preview) setPreviewError(err.message)
        setContent((c) => c || defaults)
      })
    return () => {
      live = false
      clearTimeout(fallback)
    }
  }, [preview])

  useEffect(() => {
    if (!content) return
    document.title = content.site.seoTitle
    document.querySelector('meta[name="description"]')?.setAttribute('content', content.site.seoDescription)
  }, [content])

  if (!content) return <div className="site-loading" role="status" aria-label="Loading"></div>

  return (
    <ContentContext.Provider value={content}>
      {children}
      {preview && (
        <p className="preview-note" role="status">
          {previewError ? `Preview unavailable: ${previewError}` : 'Preview of your saved draft. Visitors do not see this yet.'}
        </p>
      )}
    </ContentContext.Provider>
  )
}
