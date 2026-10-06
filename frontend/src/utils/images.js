// FotMob serves player photos and team logos from a predictable URL, so the
// frontend can build them straight from the id (no extra API request needed).
const FOTMOB = 'https://images.fotmob.com/image_resources'

export const playerImageUrl = (id) => (id ? `${FOTMOB}/playerimages/${id}.png` : '')
export const teamLogoUrl = (id) => (id ? `${FOTMOB}/logo/teamlogo/${id}.png` : '')
