import { useEffect, useRef, useState, useCallback } from 'react'
import SimplePeer from 'simple-peer'
import { Mic, MicOff, Phone } from 'lucide-react'
import { useVoiceStore } from '@/store/voiceStore'
import { useSocketStore } from '@/store/socketStore'
import { useRoomStore } from '@/store/roomStore'
import { cn } from '@/lib/utils'
import type { SignalData } from 'simple-peer'
import type { User } from '../../../shared/types'

export default function VoiceControl() {
  const micOn = useVoiceStore((s) => s.micOn)
  const peers = useVoiceStore((s) => s.peers)
  const localStream = useVoiceStore((s) => s.localStream)
  const toggleMic = useVoiceStore((s) => s.toggleMic)
  const addPeer = useVoiceStore((s) => s.addPeer)
  const removePeer = useVoiceStore((s) => s.removePeer)
  const setLocalStream = useVoiceStore((s) => s.setLocalStream)
  const voiceReset = useVoiceStore((s) => s.reset)
  const socket = useSocketStore((s) => s.socket)
  const myId = useSocketStore((s) => s.myId)
  const emitWebrtcSignal = useSocketStore((s) => s.emitWebrtcSignal)
  const users = useRoomStore((s) => s.users)
  const [started, setStarted] = useState(false)
  const [volume, setVolume] = useState(0)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number>(0)
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map())

  const createPeer = useCallback((userId: string, initiator: boolean, stream: MediaStream) => {
    const existing = useVoiceStore.getState().peers.get(userId)
    if (existing) {
      try {
        existing.peer.destroy()
      } catch (_e) { void _e }
    }

    const peer = new SimplePeer({
      initiator,
      trickle: false,
      stream,
      config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] },
    })

    peer.on('signal', (signal: SignalData) => {
      emitWebrtcSignal(userId, signal)
    })

    peer.on('stream', (remoteStream: MediaStream) => {
      addPeer(userId, peer, remoteStream)
      let audio = audioRefs.current.get(userId)
      if (!audio) {
        audio = document.createElement('audio')
        audio.autoplay = true
        audio.setAttribute('playsinline', 'true')
        audioRefs.current.set(userId, audio)
      }
      audio.srcObject = remoteStream
      audio.play().catch(() => {})
    })

    peer.on('close', () => {
      removePeer(userId)
      const audio = audioRefs.current.get(userId)
      if (audio) {
        audio.pause()
        audio.srcObject = null
        audioRefs.current.delete(userId)
      }
    })

    peer.on('error', () => {
      removePeer(userId)
      const audio = audioRefs.current.get(userId)
      if (audio) {
        audio.pause()
        audio.srcObject = null
        audioRefs.current.delete(userId)
      }
    })

    if (!initiator) {
      addPeer(userId, peer, null)
    }

    return peer
  }, [emitWebrtcSignal, addPeer, removePeer])

  const startVoice = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      setLocalStream(stream)
      setStarted(true)

      const audioCtx = new AudioContext()
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 64
      source.connect(analyser)
      analyserRef.current = analyser

      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray)
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length
        setVolume(avg)
        rafRef.current = requestAnimationFrame(updateVolume)
      }
      updateVolume()

      const otherUsers = users.filter((u) => u.id !== myId)
      otherUsers.forEach((user) => {
        createPeer(user.id, true, stream)
      })
    } catch {
      console.error('Failed to get audio stream')
    }
  }

  const stopVoice = () => {
    cancelAnimationFrame(rafRef.current)
    audioRefs.current.forEach((audio) => {
      audio.pause()
      audio.srcObject = null
    })
    audioRefs.current.clear()
    voiceReset()
    setStarted(false)
    setVolume(0)
    analyserRef.current = null
  }

  useEffect(() => {
    if (!socket) return

    const onUserJoined = (data: { user: User }) => {
      const currentStream = useVoiceStore.getState().localStream
      if (currentStream && started && data.user.id !== myId) {
        createPeer(data.user.id, true, currentStream)
      }
    }

    const onSignal = (data: { from: string; signal: SignalData }) => {
      const voiceState = useVoiceStore.getState()
      const existingEntry = voiceState.peers.get(data.from)
      if (existingEntry) {
        existingEntry.peer.signal(data.signal)
      } else if (voiceState.localStream) {
        const peer = createPeer(data.from, false, voiceState.localStream)
        peer.signal(data.signal)
      }
    }

    socket.on('room:user-joined', onUserJoined)
    socket.on('webrtc:signal', onSignal)
    return () => {
      socket.off('room:user-joined', onUserJoined)
      socket.off('webrtc:signal', onSignal)
    }
  }, [socket, createPeer, started, myId])

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current)
      audioRefs.current.forEach((audio) => {
        audio.pause()
        audio.srcObject = null
      })
      audioRefs.current.clear()
      voiceReset()
    }
  }, [voiceReset])

  const bars = Array.from({ length: 8 }, (_, i) => {
    const threshold = (i + 1) * 12
    const active = volume > threshold
    return (
      <div
        key={i}
        className={cn(
          'w-1 rounded-full transition-all duration-75',
          active ? 'bg-sky-400' : 'bg-slate-600'
        )}
        style={{ height: active ? `${4 + (volume / 255) * (i + 1) * 3}px` : '4px' }}
      />
    )
  })

  const peerCount = peers.size

  return (
    <div className="p-4 border-b border-slate-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-slate-300 text-sm font-medium">语音</h3>
        {started && peerCount > 0 && (
          <span className="text-xs text-sky-400">{peerCount} 人已连接</span>
        )}
      </div>

      <div className="flex flex-col items-center gap-3">
        <button
          onClick={started ? stopVoice : startVoice}
          className={cn(
            'w-16 h-16 rounded-full flex items-center justify-center transition-all',
            started
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
              : 'bg-sky-500/20 text-sky-400 hover:bg-sky-500/30'
          )}
        >
          {started ? <Phone size={24} /> : <Mic size={24} />}
        </button>

        {started && (
          <>
            <button
              onClick={toggleMic}
              className={cn(
                'w-12 h-12 rounded-full flex items-center justify-center transition-all relative',
                micOn
                  ? 'bg-sky-500/30 text-sky-400'
                  : 'bg-slate-700 text-slate-400'
              )}
            >
              {micOn ? <Mic size={20} /> : <MicOff size={20} />}
              {micOn && (
                <span className="absolute inset-0 rounded-full border-2 border-sky-400 animate-ping opacity-30" />
              )}
            </button>

            <div className="flex items-end gap-0.5 h-6">{bars}</div>
          </>
        )}
      </div>
    </div>
  )
}
