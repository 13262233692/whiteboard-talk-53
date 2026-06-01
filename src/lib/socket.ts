import { io, Socket } from 'socket.io-client'
import type { ServerToClientEvents, ClientToServerEvents } from '../../shared/types.js'

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(
  window.location.origin,
  { autoConnect: false },
)
