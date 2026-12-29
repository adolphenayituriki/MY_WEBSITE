// Describes every editable part of the site. The dashboard builds its forms
// from this, so a new field only needs a line here.
// `lines` is a list of short texts, edited one per line.
const text = (key, label, extra) => ({ key, label, type: 'text', ...extra })
const area = (key, label, extra) => ({ key, label, type: 'textarea', ...extra })
const lines = (key, label, extra) => ({ key, label, type: 'lines', ...extra })
const image = (key, label, extra) => ({ key, label, type: 'image', ...extra })
const pdf = (key, label, extra) => ({ key, label, type: 'pdf', ...extra })
const url = (key, label, extra) => ({ key, label, type: 'url', ...extra })
const icon = (key = 'icon', label = 'Icon') => ({ key, label, type: 'icon' })

export const groups = [
  {
    id: 'sections', title: 'Sections and menu', icon: 'fa-table-list',
    help: 'Reorder the page, hide a section, and choose where each one appears in the menu.',
    list: {
      item: 'section', fixed: true, name: (s) => groups.find((g) => g.section === s.id)?.title || s.title, badge: (s) => (s.visible ? '' : 'Hidden'),
      fields: [
        { key: 'visible', label: 'Show this section on the website', type: 'toggle' },
        text('title', 'Heading'),
        area('intro', 'Short text under the heading', { rows: 2 }),
        { key: 'menu', label: 'Place in the menu', type: 'select', options: [['top', 'Main menu'], ['about', 'Inside "About"'], ['none', 'Not in the menu']] },
        text('menuLabel', 'Menu label', { help: 'Leave empty to use the heading.' }),
        icon('icon', 'Menu icon'),
      ],
    },
  },
  {
    id: 'hero', title: 'Top banner', icon: 'fa-panorama',
    help: 'The first screen visitors see, with the photo slideshow. The location shown here comes from Contact.',
    fields: [
      text('firstName', 'First part of the name'), text('lastName', 'Highlighted part of the name'),
      text('tagline', 'Tagline'), area('intro', 'Introduction'),
      text('primaryButton', 'Main button (goes to Projects)'), text('secondaryButton', 'Second button (goes to CV)'),
      lines('badges', 'Badges'), image('bgImage', 'Background photo'),
      { key: 'slides', label: 'Slideshow photos', type: 'list', item: 'photo', name: (s) => s.title, image: 'src',
        fields: [image('src', 'Photo'), text('title', 'Title'), text('meta', 'Place or date')] },
    ],
  },
  {
    id: 'facts', title: 'Key facts', icon: 'fa-hashtag', section: 'facts',
    help: 'The number strip under the banner. Type {projects} or {certifications} as the value to count them automatically.',
    list: { item: 'fact', name: (f) => f.label, fields: [text('value', 'Value'), text('label', 'Label')] },
  },
  {
    id: 'services', title: 'Services', icon: 'fa-screwdriver-wrench', section: 'services',
    help: 'Three services fit the connected map best.',
    list: {
      item: 'service', name: (s) => s.title,
      fields: [
        text('title', 'Name'), icon(), area('short', 'Summary', { rows: 2 }),
        lines('details', 'What it covers', { help: 'One point per line. "Label: explanation" shows the label in bold.' }),
        { key: 'projectIds', label: 'Projects that show this service', type: 'projects' },
      ],
    },
  },
  {
    id: 'projects', title: 'Projects', icon: 'fa-folder-open', section: 'projects',
    list: {
      item: 'project', name: (p) => p.title, image: 'img', badge: (p) => p.category, addFirst: true,
      fields: [
        text('title', 'Name'), text('category', 'Category', { suggest: true, help: 'Used for the filter buttons.' }),
        image('img', 'Screenshot'), area('desc', 'Short description'),
        url('liveUrl', 'Website link'), url('githubUrl', 'GitHub link'),
        lines('tags', 'Technologies'), lines('details', 'Details shown when opened'),
      ],
    },
  },
  {
    id: 'about', title: 'About me', icon: 'fa-user', section: 'about',
    fields: [
      text('name', 'Name'), text('button', 'Button text'), image('image', 'Photo'),
      lines('paragraphs', 'Text', { rows: 8, help: 'Each line is a new paragraph.' }),
      lines('highlights', 'Highlights'),
    ],
  },
  {
    id: 'experience', title: 'Experience', icon: 'fa-briefcase', section: 'cv',
    help: 'The timeline in the CV section.',
    list: {
      item: 'entry', name: (e) => e.title, badge: (e) => e.period,
      fields: [
        { key: 'type', label: 'Type', type: 'select', options: [['work', 'Work'], ['education', 'Education'], ['award', 'Award']] },
        text('title', 'Title'), text('org', 'Organisation'), text('period', 'Period'), lines('points', 'Details'),
      ],
    },
  },
  {
    id: 'cv', title: 'Full CV', icon: 'fa-file-lines',
    help: 'The CV visitors can download or read on the website. Everything here is public, including the phone numbers of referees.',
    fields: [
      pdf('pdfUrl', 'CV file (PDF)'), text('name', 'Name'), text('role', 'Role'), image('image', 'Photo'),
      { key: 'contact', label: 'Contact details', type: 'group',
        fields: [text('email', 'Email'), text('phone', 'Phone'), text('location', 'Location'), text('website', 'Website'), text('github', 'GitHub')] },
      {
        key: 'sections', label: 'CV sections', type: 'list', item: 'section', name: (s) => s.title,
        fields: [
          text('title', 'Heading'), icon(), area('text', 'Text'),
          { key: 'items', label: 'Entries', type: 'list', item: 'entry', name: (i) => i.title,
            fields: [text('title', 'Title'), text('meta', 'Date or note'), area('text', 'Text', { rows: 2 }), lines('points', 'Points'), url('url', 'Link')] },
        ],
      },
      area('declaration', 'Declaration'), text('signature', 'Signature'),
    ],
  },
  {
    id: 'skills', title: 'Skills', icon: 'fa-code', section: 'skills',
    list: {
      item: 'group', name: (g) => g.title,
      fields: [
        text('title', 'Group name'),
        { key: 'skills', label: 'Skills', type: 'list', item: 'skill', name: (s) => s.name,
          fields: [text('name', 'Skill'), { key: 'level', label: 'Level', type: 'level' }] },
      ],
    },
  },
  {
    id: 'certifications', title: 'Certifications', icon: 'fa-certificate', section: 'certifications',
    list: { item: 'certificate', name: (c) => c.label, image: 'img', fields: [text('label', 'Name'), image('img', 'Picture of the certificate'), pdf('viewUrl', 'Certificate file (PDF)')] },
  },
  {
    id: 'gallery', title: 'Gallery', icon: 'fa-images', section: 'gallery',
    list: {
      item: 'photo', name: (g) => g.caption, image: 'src', badge: (g) => g.category,
      fields: [image('src', 'Photo'), text('caption', 'Caption'), text('category', 'Category', { suggest: true, help: 'Used for the filter buttons.' }), area('description', 'Description')],
    },
  },
  {
    id: 'platforms', title: 'Live platforms', icon: 'fa-rocket', section: 'get-started',
    list: { item: 'platform', name: (p) => p.title, fields: [text('title', 'Name'), text('button', 'Button text'), icon(), text('desc', 'Description'), url('url', 'Link')] },
  },
  {
    id: 'contact', title: 'Contact', icon: 'fa-address-book', section: 'contact',
    help: 'Messages from the form go to Messages here and to this email address.',
    fields: [
      text('email', 'Email'), text('phone', 'Phone'), text('location', 'Location'), text('responseTime', 'Response time'),
      text('cardTitle', 'Card heading'), text('formButton', 'Form button'), area('cardText', 'Card text'), area('thanks', 'Message shown after sending', { rows: 2 }),
      { key: '', label: 'Social links', type: 'heading', help: 'Leave one empty to hide its icon.' },
      text('github', 'GitHub'), text('linkedin', 'LinkedIn'), text('twitter', 'X (Twitter)'), text('facebook', 'Facebook'),
      text('instagram', 'Instagram'), text('youtube', 'YouTube'), text('tiktok', 'TikTok'),
    ],
  },
  {
    id: 'site', title: 'Site details', icon: 'fa-sliders',
    help: 'Name in the menu, footer, WhatsApp button and Google result.',
    fields: [
      text('brandMain', 'Logo text'), text('brandSub', 'Small text under the logo'), text('menuButton', 'Menu button', { help: 'Leave empty to hide it.' }),
      text('whatsapp', 'WhatsApp number', { help: 'With country code, digits only. Leave empty to hide the button.' }),
      text('footerName', 'Footer name'), text('copyright', 'Copyright line'), area('footerText', 'Footer text', { rows: 2 }),
      text('seoTitle', 'Title in Google and the browser tab'), area('seoDescription', 'Description in Google'),
    ],
  },
  {
    id: 'labels', title: 'Button wording', icon: 'fa-font',
    fields: [
      text('visitSite', 'Open a project website'), text('viewCode', 'Open project code'), text('serviceProjects', 'Heading above service projects'),
      text('serviceButton', 'Service button'), text('downloadCv', 'Download the CV'), text('readCv', 'Read the CV on the page'), text('openPdf', 'Open the CV file'),
    ],
  },
]

export const newId = () => Math.random().toString(36).slice(2, 10)

// An empty item for a list, with every field present
export function blank(fields) {
  const item = { id: newId() }
  for (const f of fields) {
    if (['lines', 'list', 'projects'].includes(f.type)) item[f.key] = []
    else if (f.type === 'level') item[f.key] = 80
    else if (f.type === 'select') item[f.key] = f.options[0][0]
    else item[f.key] = ''
  }
  return item
}

// Runs `change(field, value)` on every field and returns a new object
function walk(target, fields, change) {
  const out = { ...target }
  for (const f of fields) {
    if (!f.key || out[f.key] === undefined) continue
    if (f.type === 'group') out[f.key] = walk(out[f.key], f.fields, change)
    else if (f.type === 'list') out[f.key] = change(f, out[f.key]).map((item) => walk(item, f.fields, change))
    else out[f.key] = change(f, out[f.key])
  }
  return out
}
const allFields = groups.map((g) => (g.list ? { ...g.list, key: g.id, type: 'list' } : { key: g.id, type: 'group', fields: g.fields }))

// Every list item needs an id so edits and uploads reach the right one
export const addIds = (content) =>
  walk(content, allFields, (f, v) => (f.type === 'list' ? v.map((item) => (item.id === undefined ? { ...item, id: newId() } : item)) : v))

// Tidies spaces, blank lines and links to removed projects before saving
export function clean(content) {
  const ids = new Set(content.projects.map((p) => String(p.id)))
  return walk(content, allFields, (f, v) => {
    if (f.type === 'lines') return v.map((s) => s.trim()).filter(Boolean)
    if (f.type === 'projects') return v.filter((id) => ids.has(String(id)))
    return typeof v === 'string' ? v.trim() : v
  })
}

// Path steps are keys, or item ids inside lists
export function setIn(target, [step, ...rest], value) {
  const next = (old) => (rest.length ? setIn(old ?? {}, rest, value) : typeof value === 'function' ? value(old) : value)
  if (Array.isArray(target)) return target.map((item) => (item.id === step ? next(item) : item))
  return { ...target, [step]: next(target[step]) }
}
