import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RoomIdDisplayProps {
  roomId: string
}

export default function RoomIdDisplay({ roomId }: RoomIdDisplayProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomId)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      const textArea = document.createElement('textarea')
      textArea.value = roomId
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="animate-slide-up flex flex-col items-center gap-3 rounded-xl border border-electric-blue/30 bg-navy-light/80 p-5 backdrop-blur-sm">
      <span className="text-sm text-slate-400">房间号</span>
      <div className="flex items-center gap-3">
        <span className="font-mono text-3xl font-bold tracking-widest text-electric-blue">
          {roomId}
        </span>
        <button
          onClick={handleCopy}
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg border transition-all duration-200',
            copied
              ? 'border-online-green/50 bg-online-green/10 text-online-green'
              : 'border-electric-blue/30 bg-electric-blue/5 text-electric-blue hover:bg-electric-blue/20'
          )}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
    </div>
  )
}
