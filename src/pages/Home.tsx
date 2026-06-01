import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, PenTool, Mic } from 'lucide-react'
import { useSocketStore } from '@/store/socketStore'
import { useRoomStore } from '@/store/roomStore'
import CreateRoomCard from '@/components/lobby/CreateRoomCard'
import JoinRoomCard from '@/components/lobby/JoinRoomCard'

export default function Home() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState<string | null>(null)
  const connect = useSocketStore((s) => s.connect)
  const connected = useSocketStore((s) => s.connected)
  const socket = useSocketStore((s) => s.socket)
  const roomNickname = useRoomStore((s) => s.nickname)

  useEffect(() => {
    if (roomNickname) {
      setNickname(roomNickname)
    }
  }, [roomNickname])

  useEffect(() => {
    if (!connected) {
      connect()
    }
  }, [connected, connect])

  const handleNavigate = useCallback((roomId: string) => {
    navigate(`/room/${roomId}`)
  }, [navigate])

  const handleError = useCallback((message: string) => {
    setError(message)
    setTimeout(() => setError(null), 4000)
  }, [])

  useEffect(() => {
    if (!socket) return
    const onRoomError = (data: { message: string }) => {
      handleError(data.message)
    }
    socket.on('room:error', onRoomError)
    return () => {
      socket.off('room:error', onRoomError)
    }
  }, [socket, handleError])

  return (
    <div className="grid-bg relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[500px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-electric-blue/5 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-lg animate-fade-in space-y-8">
        <header className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-electric-blue to-electric-blue-dark text-navy shadow-lg shadow-electric-blue/20">
              <PenTool size={28} />
            </div>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white">
            白板语聊
          </h1>
          <p className="flex items-center gap-2 text-slate-400">
            <Mic size={16} className="text-electric-blue" />
            实时协作白板 · 语音畅聊 · 高效沟通
          </p>
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${connected ? 'bg-online-green animate-pulse' : 'bg-warn-red'}`}
            />
            <span className="text-xs text-slate-500">
              {connected ? '已连接' : '连接中...'}
            </span>
          </div>
        </header>

        <div className="relative">
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="输入你的昵称"
            maxLength={20}
            className="w-full rounded-xl border border-navy-lighter bg-navy-light/80 px-5 py-3.5 text-center text-white placeholder-slate-500 transition-all duration-200 focus:border-electric-blue/50 focus:outline-none focus:ring-2 focus:ring-electric-blue/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <CreateRoomCard
            nickname={nickname}
            onNavigate={handleNavigate}
            onError={handleError}
          />
          <JoinRoomCard
            nickname={nickname}
            onNavigate={handleNavigate}
            onError={handleError}
          />
        </div>
      </div>

      {error && (
        <div className="animate-slide-up fixed bottom-8 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-warn-red/30 bg-navy-light/95 px-5 py-3 shadow-2xl backdrop-blur-md">
          <span className="text-sm text-warn-red">{error}</span>
          <button
            onClick={() => setError(null)}
            className="text-slate-400 transition-colors hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
