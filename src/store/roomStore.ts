import { create } from 'zustand'
import type { Role, User } from '../../shared/types.js'

interface RoomState {
  roomId: string | null
  nickname: string
  role: Role | null
  users: User[]
  locked: boolean
  isHost: () => boolean
  onlineCount: () => number
  setRoomId: (id: string | null) => void
  setNickname: (name: string) => void
  setRole: (role: Role | null) => void
  setUsers: (users: User[]) => void
  addUser: (user: User) => void
  removeUser: (userId: string) => void
  setLocked: (locked: boolean) => void
  reset: () => void
}

const initialState = {
  roomId: null as string | null,
  nickname: '',
  role: null as Role | null,
  users: [] as User[],
  locked: false,
}

export const useRoomStore = create<RoomState>()((set, get) => ({
  ...initialState,
  isHost: () => get().role === 'host',
  onlineCount: () => get().users.length,
  setRoomId: (id) => set({ roomId: id }),
  setNickname: (name) => set({ nickname: name }),
  setRole: (role) => set({ role }),
  setUsers: (users) => set({ users }),
  addUser: (user) => set((state) => ({ users: [...state.users, user] })),
  removeUser: (userId) => set((state) => ({
    users: state.users.filter((u) => u.id !== userId),
  })),
  setLocked: (locked) => set({ locked }),
  reset: () => set(initialState),
}))
