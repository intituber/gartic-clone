import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Check, Eraser, Lightbulb, Pencil, PaintBucket, Send, Timer, Trash2, Undo2 } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { useSocket } from '../context/SocketContext'
import { floodFill } from '../lib/floodFill'
import { sounds } from '../lib/sound'

const COLORS = [
  '#111827', '#6b7280', '#ffffff', '#ef4444', '#f97316', '#f59e0b',
  '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899',
  '#92400e', '#fcd9b6',
]

type Tool = 'pen' | 'eraser' | 'fill'

function exportImage(canvas: HTMLCanvasElement, size: number, type: string, quality: number) {
  const out = document.createElement('canvas')
  const scale = Math.min(1, size / Math.max(canvas.width, canvas.height))
  out.width = Math.round(canvas.width * scale)
  out.height = Math.round(canvas.height * scale)
  const ctx = out.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(canvas, 0, 0, out.width, out.height)
  return out.toDataURL(type, quality)
}

export default function DrawingScreen() {
  const { round, roundDeadline, room, submitted, submitDrawing, sendLiveFrame } = useGame()
  const { socket } = useSocket()
  const finishRef = useRef<() => void>(() => {})
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const dirtyRef = useRef(false)
  const undoStack = useRef<ImageData[]>([])
  const submittedRef = useRef(false)
  const lastSecond = useRef(-1)
  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState(COLORS[0])
  const [brushSize, setBrushSize] = useState(6)
  const [remaining, setRemaining] = useState(round?.duration ?? 20)
  const [hasStrokes, setHasStrokes] = useState(false)

  const getCtx = () => canvasRef.current?.getContext('2d', { willReadFrequently: true }) ?? null

  const finish = () => {
    if (submittedRef.current || !canvasRef.current) return
    submittedRef.current = true
    submitDrawing(exportImage(canvasRef.current, 720, 'image/jpeg', 0.85))
  }
  finishRef.current = finish

  useEffect(() => {
    if (!socket) return
    const onTimeUp = () => finishRef.current()
    socket.on('timeUp', onTimeUp)
    return () => {
      socket.off('timeUp', onTimeUp)
    }
  }, [socket])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    const ctx = getCtx()
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, rect.width, rect.height)
  }, [])

  useEffect(() => {
    if (submitted) return
    const interval = setInterval(() => {
      const value = Math.max(0, Math.ceil((roundDeadline - Date.now()) / 1000))
      setRemaining(value)
      if (value !== lastSecond.current) {
        if (value > 0 && value <= 5) sounds.tick()
        if (value === 0 && lastSecond.current > 0) {
          sounds.buzzer()
          finishRef.current()
        }
        lastSecond.current = value
      }
    }, 250)
    return () => clearInterval(interval)
  }, [roundDeadline, submitted])

  useEffect(() => {
    if (submitted) return
    const interval = setInterval(() => {
      const canvas = canvasRef.current
      if (!canvas || !dirtyRef.current || submittedRef.current) return
      dirtyRef.current = false
      sendLiveFrame(exportImage(canvas, 160, 'image/jpeg', 0.5))
    }, 1000)
    return () => clearInterval(interval)
  }, [submitted, sendLiveFrame])

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const pushUndo = () => {
    const canvas = canvasRef.current
    const ctx = getCtx()
    if (!canvas || !ctx) return
    undoStack.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    if (undoStack.current.length > 10) undoStack.current.shift()
  }

  const startDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    if (submitted) return
    event.preventDefault()
    const canvas = canvasRef.current
    const ctx = getCtx()
    if (!canvas || !ctx) return

    pushUndo()
    const { x, y } = point(event)
    setHasStrokes(true)
    dirtyRef.current = true

    if (tool === 'fill') {
      const dpr = canvas.width / canvas.getBoundingClientRect().width
      floodFill(ctx, x * dpr, y * dpr, color)
      return
    }

    drawingRef.current = true
    canvas.setPointerCapture(event.pointerId)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.1, y + 0.1)
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color
    ctx.lineWidth = tool === 'eraser' ? brushSize * 2 : brushSize
    ctx.stroke()
  }

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || submitted) return
    event.preventDefault()
    const ctx = getCtx()
    if (!ctx) return
    const { x, y } = point(event)
    ctx.lineTo(x, y)
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color
    ctx.lineWidth = tool === 'eraser' ? brushSize * 2 : brushSize
    ctx.stroke()
    dirtyRef.current = true
  }

  const stopDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    event.preventDefault()
    drawingRef.current = false
    getCtx()?.closePath()
  }

  const undo = () => {
    const ctx = getCtx()
    const previous = undoStack.current.pop()
    if (!ctx || !previous) return
    ctx.putImageData(previous, 0, 0)
    dirtyRef.current = true
    setHasStrokes(undoStack.current.length > 0)
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = getCtx()
    if (!canvas || !ctx) return
    pushUndo()
    const rect = canvas.getBoundingClientRect()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, rect.width, rect.height)
    dirtyRef.current = true
  }

  if (submitted) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
          <Check size={44} />
        </div>
        <h1 className="text-3xl font-bold">Drawing sent!</h1>
        <p className="text-slate-400">Wait for the other players to finish…</p>
      </main>
    )
  }

  const urgent = remaining <= 5
  const toolButton = (id: Tool, icon: React.ReactNode, label: string) => (
    <button
      onClick={() => setTool(id)}
      aria-label={label}
      className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
        tool === id ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
      }`}
    >
      {icon}
    </button>
  )

  return (
    <main className="flex min-h-screen flex-col gap-3 p-4">
      <header className="text-center">
        <div className="text-sm uppercase tracking-widest text-indigo-400">
          Round {round?.round} / {round?.totalRounds}
        </div>
        <h1 className="text-2xl font-bold">
          Draw: <span className="text-amber-400">{round?.word}</span>
        </h1>
        {room?.hint && (
          <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-sm text-amber-300">
            <Lightbulb size={14} /> {room.hint.translation}
          </div>
        )}
      </header>

      <div className="flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3">
        <Timer className={urgent ? 'text-red-400' : 'text-amber-400'} size={22} />
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ease-linear ${urgent ? 'bg-red-400' : 'bg-amber-400'}`}
            style={{ width: `${Math.min(100, (remaining / (round?.total || 20)) * 100).toFixed(1)}%` }}
          />
        </div>
        <span className={`w-10 text-right font-mono text-xl font-bold tabular-nums ${urgent ? 'text-red-400' : 'text-amber-400'}`}>
          {remaining}s
        </span>
      </div>

      <div className="aspect-square w-full overflow-hidden rounded-3xl border-4 border-slate-800 bg-white shadow-xl">
        <canvas
          ref={canvasRef}
          className="h-full w-full"
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
        />
      </div>

      <div className="flex items-center justify-center gap-2">
        {toolButton('pen', <Pencil size={20} />, 'Pen')}
        {toolButton('eraser', <Eraser size={20} />, 'Eraser')}
        {toolButton('fill', <PaintBucket size={20} />, 'Fill')}
        <div className="ml-1 flex flex-1 items-center gap-2 rounded-xl bg-slate-900 px-3 py-3">
          <span
            className="block rounded-full bg-slate-100"
            style={{ width: 6 + brushSize / 2, height: 6 + brushSize / 2 }}
          />
          <input
            type="range"
            min={2}
            max={30}
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
            className="w-full accent-indigo-500"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {COLORS.map((swatch) => (
          <button
            key={swatch}
            onClick={() => {
              setColor(swatch)
              if (tool === 'eraser') setTool('pen')
            }}
            aria-label={`Color ${swatch}`}
            className={`h-8 w-8 rounded-full border-2 transition ${
              color === swatch && tool !== 'eraser' ? 'scale-110 border-white' : 'border-slate-600'
            }`}
            style={{ backgroundColor: swatch }}
          />
        ))}
      </div>

      <div className="flex gap-3">
        <button
          onClick={undo}
          disabled={!hasStrokes}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-800 py-3 font-semibold disabled:opacity-40"
        >
          <Undo2 size={18} /> Undo
        </button>
        <button
          onClick={clear}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-800 py-3 font-semibold"
        >
          <Trash2 size={18} /> Clear
        </button>
        <button
          onClick={finish}
          className="flex grow-[2] basis-0 items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-lg font-bold text-slate-950"
        >
          <Send size={18} /> Send
        </button>
      </div>
    </main>
  )
}
