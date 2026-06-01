import type { Server, Socket } from 'socket.io'
import type { ServerToClientEvents, ClientToServerEvents } from '../shared/types.js'
import * as store from './store.js'

interface InterServerEvents {}
interface SocketData {
  userId: string
  roomId: string
}

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>

export function setupSocketIO(io: TypedServer): void {
  io.on('connection', (socket: TypedSocket) => {
    socket.on('room:create', ({ nickname }) => {
      const { room, user } = store.createRoom(socket.id, nickname)
      socket.data.userId = user.id
      socket.data.roomId = room.id
      socket.join(room.id)
      socket.emit('room:created', { roomId: room.id })
      socket.emit('room:joined', {
        roomId: room.id,
        users: store.getRoomUsers(room.id),
        role: user.role,
      })
    })

    socket.on('room:join', ({ roomId, nickname, role }) => {
      const result = store.joinRoom(roomId, socket.id, nickname, role)
      if (!result) {
        socket.emit('room:error', { message: 'Room not found or locked' })
        return
      }

      const { room, user } = result
      socket.data.userId = user.id
      socket.data.roomId = room.id
      socket.join(room.id)

      socket.emit('room:joined', {
        roomId: room.id,
        users: store.getRoomUsers(room.id),
        role: user.role,
      })

      socket.to(room.id).emit('room:user-joined', { user })
    })

    socket.on('room:leave', () => {
      handleLeave(socket, io)
    })

    socket.on('room:kick', ({ userId }) => {
      const hostUser = store.getUser(socket.data.userId)
      if (!hostUser || hostUser.role !== 'host') {
        socket.emit('room:error', { message: 'Only host can kick' })
        return
      }

      const targetUser = store.getUser(userId)
      if (!targetUser) return

      const success = store.kickUser(socket.data.userId, userId)
      if (!success) {
        socket.emit('room:error', { message: 'Failed to kick user' })
        return
      }

      io.to(targetUser.socketId).emit('room:kicked', { reason: 'Kicked by host' })
      io.sockets.sockets.get(targetUser.socketId)?.leave(targetUser.roomId)
      socket.to(socket.data.roomId).emit('room:user-left', { userId })
    })

    socket.on('room:transfer-host', ({ userId }) => {
      const success = store.transferHost(socket.data.userId, userId)
      if (!success) {
        socket.emit('room:error', { message: 'Only host can transfer' })
        return
      }

      io.to(socket.data.roomId).emit('room:host-transferred', { newHostId: userId })
    })

    socket.on('room:toggle-lock', () => {
      const hostUser = store.getUser(socket.data.userId)
      if (!hostUser) return

      const success = store.toggleLock(socket.data.userId)
      if (!success) {
        socket.emit('room:error', { message: 'Only host can toggle lock' })
        return
      }

      const room = store.getRoom(hostUser.roomId)
      if (room) {
        io.to(socket.data.roomId).emit('room:locked', { locked: room.locked })
      }
    })

    socket.on('room:change-role', ({ userId, role }) => {
      const success = store.changeRole(socket.data.userId, userId, role)
      if (!success) {
        socket.emit('room:error', { message: 'Only host can change roles' })
        return
      }

      io.to(socket.data.roomId).emit('room:role-changed', { userId, role })
    })

    socket.on('whiteboard:draw', (data) => {
      socket.to(socket.data.roomId).emit('whiteboard:draw', data)
    })

    socket.on('whiteboard:clear', () => {
      socket.to(socket.data.roomId).emit('whiteboard:clear', { clearedBy: socket.data.userId })
    })

    socket.on('whiteboard:request-state', () => {
      const user = store.getUser(socket.data.userId)
      if (!user) return

      const room = store.getRoom(user.roomId)
      if (!room) return

      const hostUser = store.getUser(room.hostId)
      if (!hostUser) return

      io.to(hostUser.socketId).emit('whiteboard:request-state', {
        requesterId: socket.data.userId,
      })
    })

    socket.on('whiteboard:send-state', ({ requesterId, canvasJSON }) => {
      const targetUser = store.getUser(requesterId)
      if (!targetUser) return

      io.to(targetUser.socketId).emit('whiteboard:state', { canvasJSON })
    })

    socket.on('webrtc:signal', ({ to, signal }) => {
      const targetUser = store.getUser(to)
      if (!targetUser) return

      io.to(targetUser.socketId).emit('webrtc:signal', {
        from: socket.data.userId,
        signal,
      })
    })

    socket.on('disconnect', () => {
      handleLeave(socket, io)
    })
  })
}

function handleLeave(socket: TypedSocket, io: TypedServer): void {
  const { userId, roomId } = socket.data
  if (!userId || !roomId) return

  const result = store.leaveRoom(userId)
  if (!result) return

  socket.leave(roomId)

  if (result.roomEmpty) return

  socket.to(roomId).emit('room:user-left', { userId })

  if (result.newHostId) {
    io.to(roomId).emit('room:host-transferred', { newHostId: result.newHostId })
  }
}
