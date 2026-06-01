import { create } from 'zustand'
import { socket } from '@/lib/socket'
import type { WhiteboardEvent, Role, ServerToClientEvents, ClientToServerEvents } from '../../shared/types.js'
import type { Socket } from 'socket.io-client'

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>

interface SocketState {
  socket: TypedSocket | null
  connected: boolean
  myId: string
  connect: () => void
  disconnect: () => void
  emitRoomCreate: (nickname: string) => void
  emitRoomJoin: (roomId: string, nickname: string, role: Role) => void
  emitRoomLeave: () => void
  emitRoomKick: (userId: string) => void
  emitTransferHost: (userId: string) => void
  emitToggleLock: () => void
  emitChangeRole: (userId: string, role: Role) => void
  emitWhiteboardDraw: (event: WhiteboardEvent) => void
  emitWhiteboardClear: () => void
  emitWhiteboardRequestState: () => void
  emitWhiteboardSendState: (requesterId: string, canvasJSON: string) => void
  emitWebrtcSignal: (to: string, signal: any) => void
}

export const useSocketStore = create<SocketState>()((set) => ({
  socket: null,
  connected: false,
  myId: '',
  connect: () => {
    socket.on('connect', () => {
      set({ connected: true, myId: socket.id ?? '', socket: socket as TypedSocket })
    })
    socket.on('disconnect', () => {
      set({ connected: false })
    })
    socket.connect()
  },
  disconnect: () => {
    socket.disconnect()
    set({ connected: false, socket: null, myId: '' })
  },
  emitRoomCreate: (nickname) => socket.emit('room:create', { nickname }),
  emitRoomJoin: (roomId, nickname, role) => socket.emit('room:join', { roomId, nickname, role }),
  emitRoomLeave: () => socket.emit('room:leave'),
  emitRoomKick: (userId) => socket.emit('room:kick', { userId }),
  emitTransferHost: (userId) => socket.emit('room:transfer-host', { userId }),
  emitToggleLock: () => socket.emit('room:toggle-lock'),
  emitChangeRole: (userId, role) => socket.emit('room:change-role', { userId, role }),
  emitWhiteboardDraw: (event) => socket.emit('whiteboard:draw', event),
  emitWhiteboardClear: () => socket.emit('whiteboard:clear'),
  emitWhiteboardRequestState: () => socket.emit('whiteboard:request-state'),
  emitWhiteboardSendState: (requesterId, canvasJSON) => socket.emit('whiteboard:send-state', { requesterId, canvasJSON }),
  emitWebrtcSignal: (to, signal) => socket.emit('webrtc:signal', { to, signal }),
}))
