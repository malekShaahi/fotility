// FotMob serves player photos and team logos from a predictable URL, so the
// frontend can build them straight from the id (no extra API request needed).
const FOTMOB = 'https://images.fotmob.com/image_resources'

export const playerImageUrl = (id) => (id ? `${FOTMOB}/playerimages/${id}.png` : '')
export const teamLogoUrl = (id) => (id ? `${FOTMOB}/logo/teamlogo/${id}.png` : '')

// FotMob serves the same logo in several sizes. Lists/cards show logos at
// 24-56 CSS px, so the full-size PNG (5-15 KB each) is wasted bytes.
const FULL_LOGO = /(\/image_resources\/logo\/teamlogo\/\d+)\.png$/
export const smallLogoUrl = (src, size = 40) =>
  typeof src === 'string' && size <= 64 && FULL_LOGO.test(src) ? src.replace(FULL_LOGO, '$1_small.png') : src
