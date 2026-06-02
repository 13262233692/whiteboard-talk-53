import { create } from 'zustand'
import type { Instance } from 'simple-peer'

interface PeerEntry {
  peer: Instance
  stream: MediaStream | null
}

interface VoiceState {
  micOn: boolean
  peers: Map<string, PeerEntry>
  localStream: MediaStream | null
  toggleMic: () => Promise<void>
  addPeer: (userId: string, peer: Instance, stream?: MediaStream | null) => void
  removePeer: (userId: string) => void
  setLocalStream: (stream: MediaStream | null) => void
  replaceTracks: (newTrack: MediaStreamTrack | null) => void
  reset: () => void
}

export const useVoiceStore = create<VoiceState>()((set, get) => ({
  micOn: true,
  peers: new Map(),
  localStream: null,
  toggleMic: async () => {
    const { micOn, localStream, peers, replaceTracks } = get()
    const next = !micOn

    if (next) {
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        const newTrack = newStream.getAudioTracks()[0]
        
        if (localStream) {
          localStream.getTracks().forEach((track) => track.stop())
        }
        
        set({ localStream: newStream, micOn: true })
        replaceTracks(newTrack)
      } catch (_e) {
        console.error('Failed to get microphone access')
        set({ micOn: false })
      }
    } else {
      const currentStream = get().localStream
      if (currentStream) {
        currentStream.getTracks().forEach((track) => track.stop())
      }
      
      replaceTracks(null)
      set({ micOn: false })
    }
  },
  addPeer: (userId, peer, stream = null) => {
    const next = new Map(get().peers)
    next.set(userId, { peer, stream })
    set({ peers: next })
  },
  removePeer: (userId) => {
    const next = new Map(get().peers)
    const entry = next.get(userId)
    if (entry) {
      try {
        entry.peer.destroy()
      } catch (_e) { void _e }
    }
    next.delete(userId)
    set({ peers: next })
  },
  setLocalStream: (stream) => {
    const prev = get().localStream
    if (prev && prev !== stream) {
      prev.getTracks().forEach((track) => track.stop())
    }
    set({ localStream: stream })
  },
  replaceTracks: (newTrack: MediaStreamTrack | null) => {
    const { peers } = get()
    peers.forEach((entry) => {
      try {
        const pc = (entry.peer as unknown as { _pc: RTCPeerConnection })._pc
        if (!pc) return
        
        const senders = pc.getSenders()
        const audioSender = senders.find((s) => s.track?.kind === 'audio')
        if (audioSender) {
          audioSender.replaceTrack(newTrack)
        }
      } catch (_e) { void _e }
    })
  },
  reset: () => {
    const { localStream, peers } = get()
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop())
    }
    peers.forEach((entry) => {
      try {
        entry.peer.destroy()
      } catch (_e) { void _e }
    })
    set({ micOn: true, peers: new Map(), localStream: null })
  },
}))
