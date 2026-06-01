import { MousePointer, Pen, Square, Circle, Minus, Type, Eraser, Trash2, Undo2, Redo2 } from 'lucide-react'
import { FabricObject } from 'fabric'
import { useWhiteboardStore } from '@/store/whiteboardStore'
import { useSocketStore } from '@/store/socketStore'
import { cn } from '@/lib/utils'

const tools = [
  { id: 'select' as const, icon: MousePointer, label: '选择' },
  { id: 'pen' as const, icon: Pen, label: '画笔' },
  { id: 'rect' as const, icon: Square, label: '矩形' },
  { id: 'circle' as const, icon: Circle, label: '圆形' },
  { id: 'line' as const, icon: Minus, label: '线条' },
  { id: 'text' as const, icon: Type, label: '文字' },
  { id: 'eraser' as const, icon: Eraser, label: '橡皮' },
]

const presetColors = ['#38BDF8', '#EF4444', '#22C55E', '#F59E0B', '#A855F7', '#EC4899', '#FFFFFF', '#000000']

export default function Toolbar() {
  const tool = useWhiteboardStore((s) => s.tool)
  const color = useWhiteboardStore((s) => s.color)
  const strokeWidth = useWhiteboardStore((s) => s.strokeWidth)
  const canDraw = useWhiteboardStore((s) => s.canDraw)
  const setTool = useWhiteboardStore((s) => s.setTool)
  const setColor = useWhiteboardStore((s) => s.setColor)
  const setStrokeWidth = useWhiteboardStore((s) => s.setStrokeWidth)
  const emitWhiteboardClear = useSocketStore((s) => s.emitWhiteboardClear)

  if (!canDraw) {
    return (
      <div className="w-14 bg-slate-900 border-r border-slate-700 flex flex-col items-center py-3 gap-1">
        <div className="text-slate-500 text-xs mb-2">只读</div>
        <Separator />
        <ClearButton onClear={emitWhiteboardClear} />
        <Separator />
        <UndoRedoButtons />
      </div>
    )
  }

  return (
    <div className="w-14 bg-slate-900 border-r border-slate-700 flex flex-col items-center py-3 gap-1">
      {tools.map((t) => (
        <button
          key={t.id}
          onClick={() => setTool(t.id)}
          className={cn(
            'w-10 h-10 rounded-lg flex items-center justify-center transition-all',
            tool === t.id
              ? 'bg-sky-500/20 text-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.3)]'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-300'
          )}
          title={t.label}
        >
          <t.icon size={18} />
        </button>
      ))}

      <Separator />

      <div className="flex flex-col items-center gap-1.5 px-1">
        {presetColors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className={cn(
              'w-6 h-6 rounded-full border-2 transition-all',
              color === c ? 'border-sky-400 scale-110' : 'border-slate-600 hover:border-slate-400'
            )}
            style={{ backgroundColor: c }}
          />
        ))}
        <label className="w-6 h-6 rounded-full border-2 border-slate-600 cursor-pointer overflow-hidden relative hover:border-slate-400">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
          <div className="w-full h-full" style={{ background: `conicgradient(red,yellow,lime,aqua,blue,magenta,red)` }} />
        </label>
      </div>

      <Separator />

      <div className="flex flex-col items-center gap-1 px-1 w-full">
        <span className="text-slate-500 text-[10px]">{strokeWidth}px</span>
        <input
          type="range"
          min={1}
          max={10}
          value={strokeWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="w-10 accent-sky-400"
        />
      </div>

      <Separator />

      <ClearButton onClear={emitWhiteboardClear} />
      <Separator />
      <UndoRedoButtons />
    </div>
  )
}

function Separator() {
  return <div className="w-8 h-px bg-slate-700 my-1" />
}

function ClearButton({ onClear }: { onClear: () => void }) {
  return (
    <button
      onClick={onClear}
      className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-all"
      title="清空画布"
    >
      <Trash2 size={18} />
    </button>
  )
}

function UndoRedoButtons() {
  const emitWhiteboardDraw = useSocketStore((s) => s.emitWhiteboardDraw)

  const handleUndo = () => {
    const canvasEl = document.querySelector('.lower-canvas') as (HTMLCanvasElement & { __fabricCanvas?: { getObjects: () => FabricObject[]; remove: (obj: FabricObject) => void; renderAll: () => void } }) | null
    if (!canvasEl) return
    const fabricCanvas = canvasEl.__fabricCanvas
    if (!fabricCanvas) return
    const objects = fabricCanvas.getObjects()
    if (objects.length === 0) return
    const last = objects[objects.length - 1]
    fabricCanvas.remove(last)
    fabricCanvas.renderAll()
    emitWhiteboardDraw({ type: 'object:removed', data: last.toJSON(), userId: '' })
  }

  const handleRedo = () => {
    emitWhiteboardDraw({ type: 'object:added', data: null, userId: '' })
  }

  return (
    <>
      <button
        onClick={handleUndo}
        className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-slate-300 transition-all"
        title="撤销"
      >
        <Undo2 size={18} />
      </button>
      <button
        onClick={handleRedo}
        className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-slate-300 transition-all"
        title="重做"
      >
        <Redo2 size={18} />
      </button>
    </>
  )
}
