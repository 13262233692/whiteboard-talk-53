import { useState } from 'react'
import { Copy, Lock, Unlock, LogOut, Check } from 'lucide-react'
import { useRoomStore } from '@/store/roomStore'
import { useSocketStore } from '@/store/socketStore'
import { cn } from '@/lib/utils'

export default function TopBar() {
  const roomId = useRoomStore((s) => s.roomId)
  const locked = useRoomStore((s) => s.locked)
  const isHost = useRoomStore((s) => s.isHost)
  const onlineCount = useRoomStore((s) => s.onlineCount)
  const emitToggleLock = useSocketStore((s) => s.emitToggleLock)
  const emitRoomLeave = useSocketStore((s) => s.emitRoomLeave)
  const [copied, setCopied] = useState(false)
  const [showExit, setShowExit] = useState(false)

  const handleCopy = async () => {
    if (!roomId) return
    await navigator.clipboard.writeText(roomId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleExit = () => {
    emitRoomLeave()
    window.location.href = '/'
  }

  return (
    <>
      <div className="h-14 bg-slate-900 border-b border-slate-700 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-800 rounded-lg px-3 py-1.5">
            <span className="text-slate-400 text-sm">房间</span>
            <span className="font-mono text-sky-400 text-sm tracking-wider">{roomId}</span>
            <button
              onClick={handleCopy}
              className="text-slate-400 hover:text-sky-400 transition-colors"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>

          {isHost() && (
            <button
              onClick={emitToggleLock}
              className={cn(
                'flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors',
                locked
                  ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-300'
              )}
            >
              {locked ? <Lock size={12} /> : <Unlock size={12} />}
              {locked ? '已锁定' : '未锁定'}
            </button>
          )}

          {!isHost() && locked && (
            <span className="flex items-center gap-1 px-2 py-1 rounded-md text-xs bg-red-500/20 text-red-400">
              <Lock size={12} />
              已锁定
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-800 rounded-full px-3 py-1">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300 text-sm">{onlineCount()}</span>
            <span className="text-slate-500 text-xs">在线</span>
          </div>

          <button
            onClick={() => setShowExit(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors text-sm"
          >
            <LogOut size={14} />
            退出
          </button>
        </div>
      </div>

      {showExit && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-slate-800 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
            <h3 className="text-white text-lg font-medium mb-2">确认退出</h3>
            <p className="text-slate-400 text-sm mb-5">退出后将离开当前房间，确定要退出吗？</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowExit(false)}
                className="px-4 py-2 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors text-sm"
              >
                取消
              </button>
              <button
                onClick={handleExit}
                className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors text-sm"
              >
                确认退出
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
