import { useState } from 'react'
import { Crown, Eye, Shield, Mic, MicOff, MoreVertical, LogOut, ArrowRightLeft, UserCog } from 'lucide-react'
import { useRoomStore } from '@/store/roomStore'
import { useSocketStore } from '@/store/socketStore'
import { useVoiceStore } from '@/store/voiceStore'
import { cn } from '@/lib/utils'
import type { User } from '../../../shared/types'

export default function ParticipantList() {
  const users = useRoomStore((s) => s.users)
  const isHost = useRoomStore((s) => s.isHost)
  const myId = useSocketStore((s) => s.myId)
  const peers = useVoiceStore((s) => s.peers)

  return (
    <div className="p-4">
      <h3 className="text-slate-300 text-sm font-medium mb-3">参与者 ({users.length})</h3>
      <div className="space-y-1">
        {users.map((user) => (
          <ParticipantItem
            key={user.id}
            user={user}
            isMe={user.id === myId}
            isHost={isHost()}
            hasVoice={peers.has(user.id)}
          />
        ))}
      </div>
    </div>
  )
}

function ParticipantItem({ user, isMe, isHost, hasVoice }: { user: User; isMe: boolean; isHost: boolean; hasVoice: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const emitRoomKick = useSocketStore((s) => s.emitRoomKick)
  const emitTransferHost = useSocketStore((s) => s.emitTransferHost)
  const emitChangeRole = useSocketStore((s) => s.emitChangeRole)

  const roleBadge = {
    host: { icon: Crown, label: '主持', className: 'bg-amber-500/20 text-amber-400' },
    member: { icon: Shield, label: '成员', className: 'bg-sky-500/20 text-sky-400' },
    viewer: { icon: Eye, label: '观众', className: 'bg-slate-600/50 text-slate-400' },
  }[user.role]

  const BadgeIcon = roleBadge.icon

  return (
    <div className="group flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800 transition-colors relative">
      <div className={cn(
        'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium shrink-0',
        user.role === 'host' ? 'bg-amber-500/30 text-amber-400' : 'bg-sky-500/30 text-sky-400'
      )}>
        {user.nickname.charAt(0).toUpperCase()}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-200 text-sm truncate">{user.nickname}</span>
          {isMe && <span className="text-slate-500 text-xs">(我)</span>}
        </div>
        <span className={cn('inline-flex items-center gap-0.5 text-[10px] px-1 py-0.5 rounded', roleBadge.className)}>
          <BadgeIcon size={10} />
          {roleBadge.label}
        </span>
      </div>

      <div className="flex items-center gap-1">
        {hasVoice && (
          <Mic size={12} className="text-emerald-400" />
        )}
        {!hasVoice && user.micOn && (
          <MicOff size={12} className="text-slate-500" />
        )}

        {isHost && !isMe && user.role !== 'host' && (
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-200 transition-all p-0.5"
          >
            <MoreVertical size={14} />
          </button>
        )}
      </div>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-0 top-8 z-20 bg-slate-800 border border-slate-600 rounded-lg shadow-xl py-1 min-w-[140px]">
            <button
              onClick={() => { emitTransferHost(user.id); setMenuOpen(false) }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
            >
              <ArrowRightLeft size={14} />转让主持
            </button>
            {user.role !== 'member' && (
              <button
                onClick={() => { emitChangeRole(user.id, 'member'); setMenuOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
              >
                <UserCog size={14} />设为成员
              </button>
            )}
            {user.role !== 'viewer' && (
              <button
                onClick={() => { emitChangeRole(user.id, 'viewer'); setMenuOpen(false) }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
              >
                <Eye size={14} />设为观众
              </button>
            )}
            <div className="border-t border-slate-600 my-1" />
            <button
              onClick={() => { emitRoomKick(user.id); setMenuOpen(false) }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut size={14} />踢出房间
            </button>
          </div>
        </>
      )}
    </div>
  )
}
