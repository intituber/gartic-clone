import { useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { isMuted, setMuted } from '../lib/sound'

export default function MuteButton() {
  const [muted, setState] = useState(isMuted())
  return (
    <button
      onClick={() => {
        setMuted(!muted)
        setState(!muted)
      }}
      aria-label={muted ? 'Unmute' : 'Mute'}
      className="fixed top-3 right-3 z-[70] rounded-full bg-slate-800/80 p-3 text-slate-300 backdrop-blur hover:bg-slate-700"
    >
      {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
    </button>
  )
}
