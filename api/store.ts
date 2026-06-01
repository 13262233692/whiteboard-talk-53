import type { Room, User, Role } from '../shared/types.js'
import { v4 } from 'uuid'

interface StoredUser extends User {
  socketId: string
  roomId: string
}

const rooms = new Map<string, Room>()
const users = new Map<string, StoredUser>()
const roomUsers = new Map<string, Set<string>>()
const whiteboardState = new Map<string, string>()

function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export function createRoom(hostSocketId: string, nickname: string): { room: Room; user: User } {
  const roomId = generateRoomId()
  const userId = v4()

  const room: Room = {
    id: roomId,
    hostId: userId,
    locked: false,
    createdAt: Date.now(),
  }

  const user: User = {
    id: userId,
    nickname,
    role: 'host',
    micOn: false,
  }

  const storedUser: StoredUser = {
    ...user,
    socketId: hostSocketId,
    roomId,
  }

  rooms.set(roomId, room)
  users.set(userId, storedUser)
  roomUsers.set(roomId, new Set([userId]))

  return { room, user }
}

export function joinRoom(roomId: string, socketId: string, nickname: string, role: Role): { room: Room; user: User } | null {
  const room = rooms.get(roomId)
  if (!room) return null

  if (room.locked && role !== 'host') return null

  const userId = v4()

  const user: User = {
    id: userId,
    nickname,
    role,
    micOn: false,
  }

  const storedUser: StoredUser = {
    ...user,
    socketId,
    roomId,
  }

  users.set(userId, storedUser)
  roomUsers.get(roomId)!.add(userId)

  return { room, user }
}

export function leaveRoom(userId: string): { roomId: string; roomEmpty: boolean; newHostId?: string } | null {
  const user = users.get(userId)
  if (!user) return null

  const { roomId } = user
  const room = rooms.get(roomId)
  const userSet = roomUsers.get(roomId)

  if (!room || !userSet) return null

  userSet.delete(userId)
  users.delete(userId)

  let newHostId: string | undefined

  if (room.hostId === userId && userSet.size > 0) {
    const nextUserId = userSet.values().next().value!
    const nextUser = users.get(nextUserId)!
    nextUser.role = 'host'
    room.hostId = nextUserId
    newHostId = nextUserId
  }

  const roomEmpty = userSet.size === 0
  if (roomEmpty) {
    rooms.delete(roomId)
    roomUsers.delete(roomId)
    whiteboardState.delete(roomId)
  }

  return { roomId, roomEmpty, newHostId }
}

export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId)
}

export function getRoomUsers(roomId: string): User[] {
  const userSet = roomUsers.get(roomId)
  if (!userSet) return []
  return Array.from(userSet)
    .map((id) => users.get(id))
    .filter((u): u is StoredUser => u !== undefined)
    .map(({ socketId: _, roomId: __, ...rest }) => rest)
}

export function getUser(userId: string): StoredUser | undefined {
  return users.get(userId)
}

export function getUserBySocketId(socketId: string): StoredUser | undefined {
  for (const user of users.values()) {
    if (user.socketId === socketId) return user
  }
  return undefined
}

export function kickUser(hostId: string, targetUserId: string): boolean {
  const host = users.get(hostId)
  if (!host || host.role !== 'host') return false

  const room = rooms.get(host.roomId)
  if (!room || room.hostId !== hostId) return false

  const target = users.get(targetUserId)
  if (!target || target.roomId !== host.roomId) return false

  const userSet = roomUsers.get(host.roomId)
  if (userSet) userSet.delete(targetUserId)
  users.delete(targetUserId)

  return true
}

export function transferHost(hostId: string, targetUserId: string): boolean {
  const host = users.get(hostId)
  if (!host || host.role !== 'host') return false

  const room = rooms.get(host.roomId)
  if (!room || room.hostId !== hostId) return false

  const target = users.get(targetUserId)
  if (!target || target.roomId !== host.roomId) return false

  host.role = 'member'
  target.role = 'host'
  room.hostId = targetUserId

  return true
}

export function toggleLock(hostId: string): boolean {
  const host = users.get(hostId)
  if (!host || host.role !== 'host') return false

  const room = rooms.get(host.roomId)
  if (!room) return false

  room.locked = !room.locked
  return true
}

export function changeRole(hostId: string, targetUserId: string, newRole: Role): boolean {
  const host = users.get(hostId)
  if (!host || host.role !== 'host') return false

  const room = rooms.get(host.roomId)
  if (!room) return false

  const target = users.get(targetUserId)
  if (!target || target.roomId !== host.roomId) return false

  if (targetUserId === hostId) return false

  target.role = newRole
  return true
}

export function setWhiteboardState(roomId: string, canvasJSON: string): void {
  whiteboardState.set(roomId, canvasJSON)
}

export function getWhiteboardState(roomId: string): string | undefined {
  return whiteboardState.get(roomId)
}
