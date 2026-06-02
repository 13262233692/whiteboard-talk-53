import { useState } from 'react'
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import VoiceControl from './VoiceControl'
import ParticipantList from './ParticipantList'
import Transcript from './Transcript'

export default function RightPanel() {
  const [collapsed, setCollapsed] = useState(false)

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="w-10 bg-slate-900 border-l border-slate-700 flex items-center justify-center text-slate-400 hover:text-sky-400 transition-colors"
      >
        <PanelRightOpen size={18} />
      </button>
    )
  }

  return (
    <div className="w-72 bg-slate-900 border-l border-slate-700 flex flex-col shrink-0">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700">
        <span className="text-slate-400 text-xs">面板</span>
        <button
          onClick={() => setCollapsed(true)}
          className="text-slate-400 hover:text-sky-400 transition-colors"
        >
          <PanelRightClose size={16} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <VoiceControl />
        <Transcript />
        <ParticipantList />
      </div>
    </div>
  )
}
