import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import TopBar from '@/components/room/TopBar'
import Toolbar from '@/components/room/Toolbar'
import WhiteboardCanvas from '@/components/room/Canvas'
import RightPanel from '@/components/room/RightPanel'
import { useSocketStore } from '@/store/socketStore'
import { useRoomStore } from '@/store/roomStore'
import { useVoiceStore } from '@/store/voiceStore'
import type { User, Role } from '../../shared/types'

export default function Room() {
  const navigate = useNavigate()
  const socket = useSocketStore((s) => s.socket)
  const myId = useSocketStore((s) => s.myId)
  const roomId = useRoomStore((s) => s.roomId)
  const storeRef = useRef({ myId })
  storeRef.current = { myId }

  useEffect(() => {
    if (!roomId) {
      navigate('/')
    }
  }, [roomId, navigate])

  useEffect(() => {
    if (!socket) return

    const onUserJoined = (data: { user: User }) => {
      useRoomStore.getState().addUser(data.user)
    }

    const onUserLeft = (data: { userId: string }) => {
      useRoomStore.getState().removeUser(data.userId)
      useVoiceStore.getState().removePeer(data.userId)
    }

    const onKicked = () => {
      useRoomStore.getState().reset()
      useVoiceStore.getState().reset()
      navigate('/')
    }

    const onHostTransferred = (data: { newHostId: string }) => {
      const roomState = useRoomStore.getState()
      const updated = roomState.users.map((u) => ({
        ...u,
        role: (u.id === data.newHostId ? 'host' : u.role === 'host' ? 'member' : u.role) as Role,
      }))
      roomState.setUsers(updated)
      if (data.newHostId === storeRef.current.myId) {
        roomState.setRole('host')
      } else if (roomState.role === 'host') {
        roomState.setRole('member')
      }
    }

    const onLocked = (data: { locked: boolean }) => {
      useRoomStore.getState().setLocked(data.locked)
    }

    const onRoleChanged = (data: { userId: string; role: Role }) => {
      const roomState = useRoomStore.getState()
      const updated = roomState.users.map((u) =>
        u.id === data.userId ? { ...u, role: data.role } : u
      )
      roomState.setUsers(updated)
      if (data.userId === storeRef.current.myId) {
        roomState.setRole(data.role)
      }
    }

    const onError = (data: { message: string }) => {
      console.error('Room error:', data.message)
    }

    socket.on('room:user-joined', onUserJoined)
    socket.on('room:user-left', onUserLeft)
    socket.on('room:kicked', onKicked)
    socket.on('room:host-transferred', onHostTransferred)
    socket.on('room:locked', onLocked)
    socket.on('room:role-changed', onRoleChanged)
    socket.on('room:error', onError)

    return () => {
      socket.off('room:user-joined', onUserJoined)
      socket.off('room:user-left', onUserLeft)
      socket.off('room:kicked', onKicked)
      socket.off('room:host-transferred', onHostTransferred)
      socket.off('room:locked', onLocked)
      socket.off('room:role-changed', onRoleChanged)
      socket.off('room:error', onError)
      useRoomStore.getState().reset()
      useVoiceStore.getState().reset()
    }
  }, [socket, navigate])

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0F172A] overflow-hidden">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Toolbar />
        <WhiteboardCanvas />
        <RightPanel />
      </div>
    </div>
  )
}
