const socialIcons = {
  github: 'fa-brands fa-github',
  linkedin: 'fa-brands fa-linkedin-in',
  twitter: 'fa-brands fa-x-twitter',
  facebook: 'fa-brands fa-facebook-f',
  instagram: 'fa-brands fa-instagram',
  youtube: 'fa-brands fa-youtube',
  tiktok: 'fa-brands fa-tiktok',
}

// Accepts "github.com/me" as well as "https://github.com/me"
export const toUrl = (value) => (/^https?:\/\//i.test(value) ? value : `https://${value}`)

export const toTel = (phone = '') => `tel:${phone.replace(/[^\d+]/g, '')}`

export const socialLinks = (contact) =>
  Object.entries(socialIcons)
    .filter(([key]) => contact[key])
    .map(([key, icon]) => ({ key, icon, href: toUrl(contact[key]) }))

// Browsers ignore the download attribute for files on another site, so
// Cloudinary is asked to send the file as a download instead.
export const toDownload = (url = '') =>
  url.includes('res.cloudinary.com') ? url.replace('/upload/', '/upload/fl_attachment/') : url
