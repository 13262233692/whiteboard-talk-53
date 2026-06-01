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
  toggleMic: () => void
  addPeer: (userId: string, peer: Instance, stream?: MediaStream | null) => void
  removePeer: (userId: string) => void
  setLocalStream: (stream: MediaStream | null) => void
  reset: () => void
}

export const useVoiceStore = create<VoiceState>()((set, get) => ({
  micOn: true,
  peers: new Map(),
  localStream: null,
  toggleMic: () => {
    const { micOn, localStream } = get()
    const next = !micOn
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = next
      })
    }
    set({ micOn: next })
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
