import { create } from 'zustand'
import { useRoomStore } from './roomStore.js'

type Tool = 'pen' | 'rect' | 'circle' | 'line' | 'text' | 'eraser' | 'select'

interface WhiteboardState {
  tool: Tool
  color: string
  strokeWidth: number
  canDraw: boolean
  setTool: (tool: Tool) => void
  setColor: (color: string) => void
  setStrokeWidth: (width: number) => void
  setCanDraw: (canDraw: boolean) => void
}

export const useWhiteboardStore = create<WhiteboardState>()((set) => ({
  tool: 'pen' as Tool,
  color: '#38BDF8',
  strokeWidth: 3,
  canDraw: true,
  setTool: (tool) => set({ tool }),
  setColor: (color) => set({ color }),
  setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
  setCanDraw: (canDraw) => set({ canDraw }),
}))

useRoomStore.subscribe((state) => {
  const canDraw = state.role !== 'viewer' && !state.locked
  useWhiteboardStore.getState().setCanDraw(canDraw)
})
