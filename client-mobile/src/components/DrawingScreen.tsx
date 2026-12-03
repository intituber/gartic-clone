import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Check, Eraser, Palette, Send, Timer, Undo2 } from 'lucide-react'
import { useGame } from '../context/GameContext'
import { useSocket } from '../context/SocketContext'

const COLORS = ['#111827', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7']

export default function DrawingScreen() {
  const { round, submitted, submitDrawing } = useGame()
  const { socket } = useSocket()
  const finishRef = useRef<() => void>(() => {})
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const undoStack = useRef<ImageData[]>([])
  const submittedRef = useRef(false)
  const [color, setColor] = useState(COLORS[0])
  const [brushSize, setBrushSize] = useState(6)
  const [remaining, setRemaining] = useState(round?.duration ?? 20)
  const [hasStrokes, setHasStrokes] = useState(false)

  const finish = () => {
    if (submittedRef.current || !canvasRef.current) return
    submittedRef.current = true
    submitDrawing(canvasRef.current.toDataURL('image/png'))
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
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, rect.width, rect.height)
  }, [])

  useEffect(() => {
    if (submitted) return
    setRemaining(round?.duration ?? 20)
    const interval = setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          clearInterval(interval)
          setTimeout(() => finishRef.current(), 0)
          return 0
        }
        return value - 1
      })
    }, 1000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round?.round, submitted])

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const startDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    if (submitted) return
    event.preventDefault()
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { willReadFrequently: true })
    if (!canvas || !ctx) return

    undoStack.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    if (undoStack.current.length > 10) undoStack.current.shift()

    drawingRef.current = true
    canvas.setPointerCapture(event.pointerId)
    const { x, y } = point(event)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 0.1, y + 0.1)
    ctx.strokeStyle = color
    ctx.lineWidth = brushSize
    ctx.stroke()
    setHasStrokes(true)
  }

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || submitted) return
    event.preventDefault()
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const { x, y } = point(event)
    ctx.lineTo(x, y)
    ctx.strokeStyle = color
    ctx.lineWidth = brushSize
    ctx.stroke()
  }

  const stopDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    event.preventDefault()
    drawingRef.current = false
    const ctx = canvasRef.current?.getContext('2d', { willReadFrequently: true })
    ctx?.closePath()
  }

  const undo = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { willReadFrequently: true })
    const previous = undoStack.current.pop()
    if (!canvas || !ctx || !previous) return
    ctx.putImageData(previous, 0, 0)
    setHasStrokes(undoStack.current.length > 0)
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { willReadFrequently: true })
    if (!canvas || !ctx) return
    const rect = canvas.getBoundingClientRect()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, rect.width, rect.height)
    undoStack.current = []
    setHasStrokes(false)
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

  return (
    <main className="flex min-h-screen flex-col gap-4 p-4">
      <header className="text-center">
        <div className="text-sm uppercase tracking-widest text-indigo-400">Round {round?.round}</div>
        <h1 className="text-2xl font-bold">
          Draw: <span className="text-amber-400">{round?.word}</span>
        </h1>
      </header>

      <div className="flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3">
        <Timer className="text-amber-400" size={22} />
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-amber-400 transition-all duration-1000 ease-linear"
            style={{ width: `${((remaining / (round?.duration || 20)) * 100).toFixed(1)}%` }}
          />
        </div>
        <span className="w-10 text-right font-mono text-xl font-bold tabular-nums text-amber-400">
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

      <div className="flex flex-wrap items-center justify-center gap-2">
        {COLORS.map((swatch) => (
          <button
            key={swatch}
            onClick={() => setColor(swatch)}
            aria-label={`Color ${swatch}`}
            className={`h-9 w-9 rounded-full border-2 transition ${
              color === swatch ? 'border-white scale-110' : 'border-transparent'
            }`}
            style={{ backgroundColor: swatch }}
          />
        ))}
        <div className="ml-2 flex items-center gap-2 rounded-full bg-slate-900 px-3 py-2">
          <Palette size={16} className="text-slate-400" />
          <input
            type="range"
            min={2}
            max={24}
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
            className="w-20 accent-indigo-500"
          />
        </div>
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
          <Eraser size={18} /> Clear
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
