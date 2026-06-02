import { create } from 'zustand'

export interface TranscriptEntry {
  id: string
  userId: string
  userName: string
  text: string
  timestamp: number
  isFinal: boolean
}

interface TranscriptState {
  isTranscribing: boolean
  entries: TranscriptEntry[]
  currentText: string
  startTranscription: () => void
  stopTranscription: () => void
  addEntry: (entry: Omit<TranscriptEntry, 'id' | 'timestamp'>) => void
  updateCurrentText: (text: string, isFinal: boolean) => void
  clearTranscript: () => void
  exportTranscript: () => string
}

export const useTranscriptStore = create<TranscriptState>()((set, get) => ({
  isTranscribing: false,
  entries: [],
  currentText: '',
  startTranscription: () => {
    set({ isTranscribing: true, currentText: '' })
  },
  stopTranscription: () => {
    const { currentText } = get()
    if (currentText.trim()) {
      get().addEntry({
        userId: 'me',
        userName: '我',
        text: currentText,
        isFinal: true,
      })
    }
    set({ isTranscribing: false, currentText: '' })
  },
  addEntry: (entry) => {
    const newEntry: TranscriptEntry = {
      ...entry,
      id: `transcript_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
    }
    set((state) => ({ entries: [...state.entries, newEntry], currentText: '' }))
  },
  updateCurrentText: (text, isFinal) => {
    set({ currentText: text })
    if (isFinal && text.trim()) {
      get().addEntry({
        userId: 'me',
        userName: '我',
        text,
        isFinal: true,
      })
    }
  },
  clearTranscript: () => {
    set({ entries: [], currentText: '' })
  },
  exportTranscript: () => {
    const { entries } = get()
    const lines = entries.map((entry) => {
      const time = new Date(entry.timestamp).toLocaleTimeString('zh-CN')
      return `${time} ${entry.userName}: ${entry.text}`
    })
    return lines.join('\n\n')
  },
}))