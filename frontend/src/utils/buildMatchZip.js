/**
 * Builds an in-memory ZIP file containing the match data as JSON and
 * returns a Blob the caller can offer as a download.
 *
 * Uses a hand-rolled minimal ZIP writer so no external library is needed.
 * Supports only stored (uncompressed) entries — sufficient for JSON text.
 */

// CRC-32 lookup table
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[i] = c
  }
  return t
})()

function crc32(data) {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function u16(n) {
  const b = new Uint8Array(2)
  new DataView(b.buffer).setUint16(0, n, true)
  return b
}
function u32(n) {
  const b = new Uint8Array(4)
  new DataView(b.buffer).setUint32(0, n, true)
  return b
}

function concat(...arrays) {
  const total = arrays.reduce((s, a) => s + a.length, 0)
  const out = new Uint8Array(total)
  let offset = 0
  for (const a of arrays) { out.set(a, offset); offset += a.length }
  return out
}

/**
 * @param {Array<{name: string, data: Uint8Array}>} entries
 * @returns {Blob}
 */
function buildZip(entries) {
  const localHeaders = []
  const centralDir = []
  let offset = 0

  for (const { name, data } of entries) {
    const nameBytes = new TextEncoder().encode(name)
    const crc = crc32(data)
    const size = data.length

    // Local file header (signature 0x04034b50)
    const local = concat(
      new Uint8Array([0x50, 0x4b, 0x03, 0x04]), // signature
      u16(20),        // version needed
      u16(0),         // general purpose bit flag
      u16(0),         // compression method: stored
      u16(0),         // last mod time
      u16(0),         // last mod date
      u32(crc),       // crc-32
      u32(size),      // compressed size
      u32(size),      // uncompressed size
      u16(nameBytes.length), // file name length
      u16(0),         // extra field length
      nameBytes,
      data,
    )

    // Central directory record (signature 0x02014b50)
    const central = concat(
      new Uint8Array([0x50, 0x4b, 0x01, 0x02]), // signature
      u16(20),        // version made by
      u16(20),        // version needed
      u16(0),         // general purpose bit flag
      u16(0),         // compression method
      u16(0),         // last mod time
      u16(0),         // last mod date
      u32(crc),
      u32(size),
      u32(size),
      u16(nameBytes.length),
      u16(0),         // extra field length
      u16(0),         // file comment length
      u16(0),         // disk number start
      u16(0),         // internal attributes
      u32(0),         // external attributes
      u32(offset),    // relative offset of local header
      nameBytes,
    )

    localHeaders.push(local)
    centralDir.push(central)
    offset += local.length
  }

  const cdSize = centralDir.reduce((s, c) => s + c.length, 0)
  const cdOffset = offset

  // End of central directory record (signature 0x06054b50)
  const eocd = concat(
    new Uint8Array([0x50, 0x4b, 0x05, 0x06]), // signature
    u16(0),                      // disk number
    u16(0),                      // disk with start of CD
    u16(entries.length),         // entries on this disk
    u16(entries.length),         // total entries
    u32(cdSize),                 // central directory size
    u32(cdOffset),               // central directory offset
    u16(0),                      // comment length
  )

  return new Blob(
    [...localHeaders, ...centralDir, eocd],
    { type: 'application/zip' },
  )
}

/**
 * Builds a ZIP blob containing match JSON and triggers a browser download.
 *
 * @param {object} detail   Mapped match detail object
 * @param {string} matchId  Used to name the file
 */
export function downloadMatchZip(detail, matchId) {
  const json = JSON.stringify(detail, null, 2)
  const data = new TextEncoder().encode(json)
  const entryName = `match-${matchId}.json`

  const blob = buildZip([{ name: entryName, data }])

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `match-${matchId}.zip`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
