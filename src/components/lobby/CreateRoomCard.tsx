import { useState } from 'react'
import { Plus, Loader2 } from 'lucide-react'
import { useSocketStore } from '@/store/socketStore'
import { useRoomStore } from '@/store/roomStore'
import RoomIdDisplay from './RoomIdDisplay'

interface CreateRoomCardProps {
  nickname: string
  onNavigate: (roomId: string) => void
  onError: (message: string) => void
}

export default function CreateRoomCard({ nickname, onNavigate, onError }: CreateRoomCardProps) {
  const [loading, setLoading] = useState(false)
  const [createdRoomId, setCreatedRoomId] = useState<string | null>(null)
  const emitRoomCreate = useSocketStore((s) => s.emitRoomCreate)
  const socket = useSocketStore((s) => s.socket)
  const setRoomId = useRoomStore((s) => s.setRoomId)
  const setNickname = useRoomStore((s) => s.setNickname)
  const setRole = useRoomStore((s) => s.setRole)

  const handleCreate = () => {
    if (!nickname.trim()) {
      onError('请先输入昵称')
      return
    }
    if (!socket) return

    setLoading(true)
    setCreatedRoomId(null)

    const onCreated = (data: { roomId: string }) => {
      setLoading(false)
      setCreatedRoomId(data.roomId)
      setRoomId(data.roomId)
      setNickname(nickname.trim())
      setRole('host')
      socket.off('room:error', onErrorEvent)
    }

    const onErrorEvent = (data: { message: string }) => {
      setLoading(false)
      onError(data.message)
      socket.off('room:created', onCreated)
    }

    socket.once('room:created', onCreated)
    socket.once('room:error', onErrorEvent)
    emitRoomCreate(nickname.trim())
  }

  const handleEnter = () => {
    if (createdRoomId) {
      onNavigate(createdRoomId)
    }
  }

  return (
    <div className="glow-border flex flex-col items-center gap-5 rounded-2xl border bg-navy-light/60 p-6 backdrop-blur-md">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-host-orange/10 text-host-orange">
        <Plus size={24} />
      </div>
      <h3 className="text-lg font-semibold text-white">创建房间</h3>
      <p className="text-center text-sm text-slate-400">
        创建一个新的白板语聊房间，自动成为房主
      </p>

      {!createdRoomId ? (
        <button
          onClick={handleCreate}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-electric-blue to-electric-blue-dark px-6 py-3 font-medium text-navy transition-all duration-200 hover:shadow-lg hover:shadow-electric-blue/25 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Plus size={18} />
          )}
          {loading ? '创建中...' : '创建房间'}
        </button>
      ) : (
        <div className="flex w-full flex-col items-center gap-4">
          <RoomIdDisplay roomId={createdRoomId} />
          <button
            onClick={handleEnter}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-online-green to-emerald-500 px-6 py-3 font-medium text-navy transition-all duration-200 hover:shadow-lg hover:shadow-online-green/25"
          >
            进入房间
          </button>
        </div>
      )}
    </div>
  )
}
