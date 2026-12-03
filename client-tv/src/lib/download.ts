export function downloadUrl(url: string, filename: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export async function downloadCollage(
  items: { image: string; username: string; word: string }[],
  filename: string,
) {
  if (items.length === 0) return
  const images = await Promise.all(items.map((item) => loadImage(item.image)))
  const cols = Math.ceil(Math.sqrt(items.length))
  const rows = Math.ceil(items.length / cols)
  const cell = 480
  const label = 56
  const pad = 16
  const canvas = document.createElement('canvas')
  canvas.width = cols * (cell + pad) + pad
  canvas.height = rows * (cell + label + pad) + pad
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  images.forEach((img, i) => {
    const x = pad + (i % cols) * (cell + pad)
    const y = pad + Math.floor(i / cols) * (cell + label + pad)
    ctx.strokeStyle = '#cbd5e1'
    ctx.strokeRect(x, y, cell, cell)
    const scale = Math.min(cell / img.width, cell / img.height)
    const w = img.width * scale
    const h = img.height * scale
    ctx.drawImage(img, x + (cell - w) / 2, y + (cell - h) / 2, w, h)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 24px system-ui, sans-serif'
    ctx.fillText(`${items[i].username} — ${items[i].word}`, x, y + cell + 36, cell)
  })

  const url = canvas.toDataURL('image/png')
  downloadUrl(url, filename)
}
