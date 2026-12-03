function hexToRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

export function floodFill(ctx: CanvasRenderingContext2D, sx: number, sy: number, hex: string, tolerance = 60) {
  const { width, height } = ctx.canvas
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  if (x0 < 0 || y0 < 0 || x0 >= width || y0 >= height) return

  const image = ctx.getImageData(0, 0, width, height)
  const data = image.data
  const [fr, fg, fb] = hexToRgb(hex)
  const start = (y0 * width + x0) * 4
  const tr = data[start]
  const tg = data[start + 1]
  const tb = data[start + 2]
  if (Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 6) return

  const matches = (i: number) =>
    Math.abs(data[i] - tr) + Math.abs(data[i + 1] - tg) + Math.abs(data[i + 2] - tb) <= tolerance

  const visited = new Uint8Array(width * height)
  const stack = new Int32Array(width * height)
  let top = 0
  stack[top++] = y0 * width + x0
  visited[y0 * width + x0] = 1

  while (top > 0) {
    const p = stack[--top]
    const i = p * 4
    data[i] = fr
    data[i + 1] = fg
    data[i + 2] = fb
    data[i + 3] = 255
    const x = p % width
    const y = (p - x) / width
    const neighbours = [
      x > 0 ? p - 1 : -1,
      x < width - 1 ? p + 1 : -1,
      y > 0 ? p - width : -1,
      y < height - 1 ? p + width : -1,
    ]
    for (const n of neighbours) {
      if (n >= 0 && !visited[n] && matches(n * 4)) {
        visited[n] = 1
        stack[top++] = n
      }
    }
  }
  ctx.putImageData(image, 0, 0)
}
