import { useEffect, useRef, useCallback } from 'react'
import { Canvas as FabricCanvas, PencilBrush, Rect, Circle, Line, IText, Path, FabricObject } from 'fabric'
import { useWhiteboardStore } from '@/store/whiteboardStore'
import { useSocketStore } from '@/store/socketStore'
import { useRoomStore } from '@/store/roomStore'
import type { WhiteboardEvent } from '../../../shared/types'
import type { TPointerEvent } from 'fabric'

type EventData = Record<string, unknown>

export default function WhiteboardCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fabricRef = useRef<FabricCanvas | null>(null)
  const isRemoteAction = useRef(false)
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null)
  const activeShapeRef = useRef<FabricObject | null>(null)

  const tool = useWhiteboardStore((s) => s.tool)
  const color = useWhiteboardStore((s) => s.color)
  const strokeWidth = useWhiteboardStore((s) => s.strokeWidth)
  const canDraw = useWhiteboardStore((s) => s.canDraw)
  const myId = useSocketStore((s) => s.myId)
  const emitWhiteboardDraw = useSocketStore((s) => s.emitWhiteboardDraw)
  const emitWhiteboardRequestState = useSocketStore((s) => s.emitWhiteboardRequestState)
  const emitWhiteboardSendState = useSocketStore((s) => s.emitWhiteboardSendState)

  const emitEvent = useCallback((type: WhiteboardEvent['type'], data: EventData | null) => {
    if (isRemoteAction.current) return
    emitWhiteboardDraw({ type, data, userId: myId })
  }, [emitWhiteboardDraw, myId])

  useEffect(() => {
    if (!canvasRef.current) return
    const fc = new FabricCanvas(canvasRef.current, {
      width: canvasRef.current.parentElement?.clientWidth ?? 800,
      height: canvasRef.current.parentElement?.clientHeight ?? 600,
      backgroundColor: '#ffffff',
      selection: true,
    })
    fabricRef.current = fc
    emitWhiteboardRequestState()

    const handleResize = () => {
      const parent = canvasRef.current?.parentElement
      if (!parent) return
      fc.setDimensions({ width: parent.clientWidth, height: parent.clientHeight })
    }
    window.addEventListener('resize', handleResize)
    handleResize()

    fc.on('path:created', (e) => {
      const pathData = (e.path as FabricObject & { toJSON?: () => EventData })?.toJSON?.()
      emitEvent('path:created', pathData ?? null)
    })
    fc.on('object:added', (e) => {
      if (isRemoteAction.current) return
      const obj = e.target as FabricObject & { type: string; toJSON?: () => EventData }
      if (obj && obj.type !== 'path') {
        emitEvent('object:added', obj.toJSON?.() ?? null)
      }
    })
    fc.on('object:modified', (e) => {
      const objData = (e.target as FabricObject & { toJSON?: () => EventData })?.toJSON?.()
      emitEvent('object:modified', objData ?? null)
    })
    fc.on('object:removed', (e) => {
      const objData = (e.target as FabricObject & { toJSON?: () => EventData })?.toJSON?.()
      emitEvent('object:removed', objData ?? null)
    })

    return () => {
      window.removeEventListener('resize', handleResize)
      fc.dispose()
      fabricRef.current = null
    }
  }, [emitEvent, emitWhiteboardRequestState])

  useEffect(() => {
    const fc = fabricRef.current
    if (!fc) return

    if (!canDraw) {
      fc.isDrawingMode = false
      fc.selection = false
      fc.forEachObject((obj) => { obj.selectable = false; obj.evented = false })
      fc.discardActiveObject()
      fc.renderAll()
      return
    }

    fc.selection = tool === 'select'
    fc.forEachObject((obj) => {
      obj.selectable = tool === 'select'
      obj.evented = tool === 'select'
    })

    if (tool === 'pen' || tool === 'eraser') {
      fc.isDrawingMode = true
      const brush = new PencilBrush(fc)
      brush.color = tool === 'eraser' ? '#ffffff' : color
      brush.width = tool === 'eraser' ? strokeWidth * 3 : strokeWidth
      fc.freeDrawingBrush = brush
    } else if (tool === 'select') {
      fc.isDrawingMode = false
      fc.defaultCursor = 'default'
    } else {
      fc.isDrawingMode = false
      fc.defaultCursor = 'crosshair'
      setupShapeHandlers(fc, tool, color, strokeWidth, shapeStartRef, activeShapeRef)
    }

    if (tool === 'select') {
      fc.discardActiveObject()
      fc.renderAll()
    }
  }, [tool, color, strokeWidth, canDraw])

  useEffect(() => {
    const socket = useSocketStore.getState().socket
    if (!socket) return

    const onDraw = (data: WhiteboardEvent) => {
      const fc = fabricRef.current
      if (!fc) return
      isRemoteAction.current = true
      try {
        if (data.type === 'path:created' && data.data) {
          const d = data.data as EventData
          const path = new Path((d.path as string) ?? '', d)
          fc.add(path)
        } else if (data.type === 'object:added' && data.data) {
          const obj = createObjectFromData(data.data as EventData)
          if (obj) fc.add(obj)
        } else if (data.type === 'object:modified' && data.data) {
          const d = data.data as EventData
          const existing = fc.getObjects().find((o) => (o as FabricObject & { objectId?: string }).objectId === d.objectId)
          if (existing) {
            existing.set(data.data as Record<string, unknown>)
            fc.renderAll()
          }
        } else if (data.type === 'object:removed' && data.data) {
          const d = data.data as EventData
          const existing = fc.getObjects().find((o) => (o as FabricObject & { objectId?: string }).objectId === d.objectId)
          if (existing) fc.remove(existing)
        }
      } catch (_e) { void _e }
      isRemoteAction.current = false
    }

    const onClear = () => {
      const fc = fabricRef.current
      if (!fc) return
      isRemoteAction.current = true
      fc.clear()
      fc.backgroundColor = '#ffffff'
      fc.renderAll()
      isRemoteAction.current = false
    }

    const onState = (data: { canvasJSON: string }) => {
      const fc = fabricRef.current
      if (!fc || !data.canvasJSON) return
      isRemoteAction.current = true
      fc.loadFromJSON(data.canvasJSON).then(() => {
        fc.renderAll()
        isRemoteAction.current = false
      }).catch(() => {
        isRemoteAction.current = false
      })
    }

    const onRequestState = (data: { requesterId: string }) => {
      const fc = fabricRef.current
      if (!fc) return
      const canvasJSON = JSON.stringify(fc.toJSON())
      emitWhiteboardSendState(data.requesterId, canvasJSON)
    }

    socket.on('whiteboard:draw', onDraw)
    socket.on('whiteboard:clear', onClear)
    socket.on('whiteboard:state', onState)
    socket.on('whiteboard:request-state', onRequestState)

    return () => {
      socket.off('whiteboard:draw', onDraw)
      socket.off('whiteboard:clear', onClear)
      socket.off('whiteboard:state', onState)
      socket.off('whiteboard:request-state', onRequestState)
    }
  }, [emitWhiteboardSendState])

  return (
    <div className="flex-1 bg-slate-800 p-3 overflow-hidden">
      <div className="w-full h-full bg-white rounded-lg shadow-2xl overflow-hidden">
        <canvas ref={canvasRef} />
      </div>
    </div>
  )
}

function createObjectFromData(data: EventData): FabricObject | null {
  try {
    switch (data?.type) {
      case 'rect':
        return new Rect({ ...data, objectId: data.objectId })
      case 'circle':
        return new Circle({ ...data, objectId: data.objectId })
      case 'line':
        return new Line(data.x1 != null ? [data.x1 as number, data.y1 as number, data.x2 as number, data.y2 as number] : [0, 0, 0, 0], { ...data, objectId: data.objectId })
      case 'i-text':
      case 'textbox':
        return new IText((data.text ?? '') as string, { ...data, objectId: data.objectId })
      case 'path':
        return new Path((data.path ?? '') as string, { ...data, objectId: data.objectId })
      default:
        return null
    }
  } catch (_e) { void _e; return null }
}

function setupShapeHandlers(
  fc: FabricCanvas,
  tool: string,
  color: string,
  strokeWidth: number,
  startRef: React.MutableRefObject<{ x: number; y: number } | null>,
  shapeRef: React.MutableRefObject<FabricObject | null>
) {
  const objectId = `obj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

  const onMouseDown = (opt: { e: TPointerEvent }) => {
    if (tool === 'text') {
      const pointer = fc.getScenePoint(opt.e)
      const text = new IText('输入文字', {
        left: pointer.x,
        top: pointer.y,
        fill: color,
        fontSize: 20,
        fontFamily: 'Noto Sans SC, sans-serif',
        editable: true,
        objectId,
      })
      fc.add(text)
      fc.setActiveObject(text)
      text.enterEditing()
      return
    }

    const pointer = fc.getScenePoint(opt.e)
    startRef.current = { x: pointer.x, y: pointer.y }

    let shape: FabricObject | null = null
    const base = { left: pointer.x, top: pointer.y, fill: 'transparent', stroke: color, strokeWidth, objectId, selectable: false, evented: false }

    if (tool === 'rect') {
      shape = new Rect({ ...base, width: 0, height: 0 })
    } else if (tool === 'circle') {
      shape = new Circle({ ...base, radius: 0 })
    } else if (tool === 'line') {
      shape = new Line([pointer.x, pointer.y, pointer.x, pointer.y], { ...base })
    }

    if (shape) {
      fc.add(shape)
      shapeRef.current = shape
    }
  }

  const onMouseMove = (opt: { e: TPointerEvent }) => {
    if (!startRef.current || !shapeRef.current) return
    const pointer = fc.getScenePoint(opt.e)
    const start = startRef.current
    const shape = shapeRef.current

    if (tool === 'rect' && shape instanceof Rect) {
      shape.set({
        width: Math.abs(pointer.x - start.x),
        height: Math.abs(pointer.y - start.y),
        left: Math.min(pointer.x, start.x),
        top: Math.min(pointer.y, start.y),
      })
    } else if (tool === 'circle' && shape instanceof Circle) {
      const radius = Math.sqrt((pointer.x - start.x) ** 2 + (pointer.y - start.y) ** 2) / 2
      shape.set({ radius })
    } else if (tool === 'line' && shape instanceof Line) {
      shape.set({ x2: pointer.x, y2: pointer.y })
    }

    fc.renderAll()
  }

  const onMouseUp = () => {
    if (shapeRef.current) {
      shapeRef.current.set({ selectable: true, evented: true })
      shapeRef.current = null
    }
    startRef.current = null
  }

  const cleanup = () => {
    fc.off('mouse:down', onMouseDown as never)
    fc.off('mouse:move', onMouseMove as never)
    fc.off('mouse:up', onMouseUp as never)
  }

  cleanup()
  fc.on('mouse:down', onMouseDown as never)
  fc.on('mouse:move', onMouseMove as never)
  fc.on('mouse:up', onMouseUp as never)

  const origDispose = fc.dispose.bind(fc)
  fc.dispose = () => {
    cleanup()
    return origDispose()
  }
}
