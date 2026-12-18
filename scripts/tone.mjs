export function tone(divisor = 240, seconds = 4) {
  const data = Buffer.alloc(44 + 48000 * 2 * seconds)
  data.write('RIFF')
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEfmt ', 8)
  for (const [idx, val] of [
    [16, 16],
    [20, 65537],
    [24, 48000],
    [28, 96000],
    [32, 1048578],
    [40, data.length - 44],
  ])
    data.writeUInt32LE(val, idx)
  data.write('data', 36)
  for (let i = 0; i < 48000 * seconds; i++)
    data.writeInt16LE(16000 * Math.sin((i * Math.PI) / divisor), 44 + i * 2)
  return data
}
// Synthetic silent MPEG-1 Layer III frames with ID3v2.3 tags.
export function tagged(cover) {
  const frame = (id, body) => {
    const head = Buffer.alloc(10)
    head.write(id)
    head.writeUInt32BE(body.length, 4)
    return Buffer.concat([head, body])
  }
  const tags = Buffer.concat([
    frame('TIT2', Buffer.from('\0Sunrise')),
    frame('TPE1', Buffer.from('\0Cosmic Artist')),
    frame('TALB', Buffer.from('\0First Light')),
    frame('APIC', Buffer.concat([Buffer.from('\0image/jpeg\0\x03\0'), cover])),
  ])
  const head = Buffer.from([73, 68, 51, 3, 0, 0, 0, 0, 0, 0])
  for (let i = 0; i < 4; i++) head[9 - i] = (tags.length >>> (7 * i)) & 127
  const silent = Buffer.alloc(417)
  silent.writeUInt32BE(0xfffb9000)
  return Buffer.concat([head, tags, ...Array(180).fill(silent)])
}
