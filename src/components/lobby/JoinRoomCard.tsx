import { useState } from 'react'
import { LogIn, Loader2, Eye, Mic, type LucideIcon } from 'lucide-react'
import { useSocketStore } from '@/store/socketStore'
import { useRoomStore } from '@/store/roomStore'
import type { Role, User } from '../../../shared/types'
import { cn } from '@/lib/utils'

interface JoinRoomCardProps {
  nickname: string
  onNavigate: (roomId: string) => void
  onError: (message: string) => void
}

export default function JoinRoomCard({ nickname, onNavigate, onError }: JoinRoomCardProps) {
  const [roomIdInput, setRoomIdInput] = useState('')
  const [role, setRole] = useState<Role>('member')
  const [loading, setLoading] = useState(false)
  const emitRoomJoin = useSocketStore((s) => s.emitRoomJoin)
  const socket = useSocketStore((s) => s.socket)
  const setRoomId = useRoomStore((s) => s.setRoomId)
  const setNickname = useRoomStore((s) => s.setNickname)
  const setRoleStore = useRoomStore((s) => s.setRole)
  const setUsers = useRoomStore((s) => s.setUsers)

  const handleJoin = () => {
    if (!nickname.trim()) {
      onError('请先输入昵称')
      return
    }
    if (!roomIdInput.trim()) {
      onError('请输入房间号')
      return
    }
    if (!socket) return

    setLoading(true)

    const onJoined = (data: { roomId: string; users: User[]; role: Role }) => {
      setLoading(false)
      setRoomId(data.roomId)
      setNickname(nickname.trim())
      setRoleStore(data.role)
      setUsers(data.users)
      socket.off('room:error', onErrorEvent)
      onNavigate(data.roomId)
    }

    const onErrorEvent = (data: { message: string }) => {
      setLoading(false)
      onError(data.message)
      socket.off('room:joined', onJoined)
    }

    socket.once('room:joined', onJoined)
    socket.once('room:error', onErrorEvent)
    emitRoomJoin(roomIdInput.trim(), nickname.trim(), role)
  }

  const roles: { value: Role; label: string; icon: LucideIcon }[] = [
    { value: 'member', label: '成员', icon: Mic },
    { value: 'viewer', label: '观众', icon: Eye },
  ]

  return (
    <div className="glow-border flex flex-col items-center gap-5 rounded-2xl border bg-navy-light/60 p-6 backdrop-blur-md">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-electric-blue/10 text-electric-blue">
        <LogIn size={24} />
      </div>
      <h3 className="text-lg font-semibold text-white">加入房间</h3>

      <div className="w-full space-y-4">
        <div className="relative">
          <input
            type="text"
            value={roomIdInput}
            onChange={(e) => setRoomIdInput(e.target.value)}
            placeholder="输入房间号"
            maxLength={20}
            className="w-full rounded-xl border border-navy-lighter bg-navy/80 px-4 py-3 font-mono text-center text-lg tracking-widest text-white placeholder-slate-500 transition-all duration-200 focus:border-electric-blue/50 focus:outline-none focus:ring-2 focus:ring-electric-blue/20"
          />
        </div>

        <div className="flex items-center justify-center gap-3">
          <span className="text-sm text-slate-400">角色</span>
          {roles.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setRole(value)}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-4 py-2 text-sm transition-all duration-200',
                role === value
                  ? value === 'member'
                    ? 'border-electric-blue/50 bg-electric-blue/10 text-electric-blue shadow-md shadow-electric-blue/10'
                    : 'border-host-orange/50 bg-host-orange/10 text-host-orange shadow-md shadow-host-orange/10'
                  : 'border-navy-lighter bg-navy/50 text-slate-400 hover:border-slate-500'
              )}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        <button
          onClick={handleJoin}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-electric-blue to-electric-blue-dark px-6 py-3 font-medium text-navy transition-all duration-200 hover:shadow-lg hover:shadow-electric-blue/25 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <LogIn size={18} />
          )}
          {loading ? '加入中...' : '加入房间'}
        </button>
      </div>
    </div>
  )
}
