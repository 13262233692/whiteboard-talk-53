import { useEffect, useRef } from 'react'
import { useTranscriptStore } from '@/store/transcriptStore'
import { useRoomStore } from '@/store/roomStore'

type SpeechRecognitionResult = { [index: number]: { transcript: string }; isFinal: boolean }

declare global {
  interface Window {
    SpeechRecognition?: {
      new (): {
        continuous: boolean
        interimResults: boolean
        lang: string
        start(): void
        abort(): void
        onresult: (event: { resultIndex: number; results: SpeechRecognitionResult[] }) => void
        onerror: (event: { error: string }) => void
        onend: () => void
      }
    }
    webkitSpeechRecognition?: typeof window.SpeechRecognition
  }
}

export default function Transcript() {
  const isTranscribing = useTranscriptStore((s) => s.isTranscribing)
  const currentText = useTranscriptStore((s) => s.currentText)
  const entries = useTranscriptStore((s) => s.entries)
  const startTranscription = useTranscriptStore((s) => s.startTranscription)
  const stopTranscription = useTranscriptStore((s) => s.stopTranscription)
  const updateCurrentText = useTranscriptStore((s) => s.updateCurrentText)
  const clearTranscript = useTranscriptStore((s) => s.clearTranscript)
  const exportTranscript = useTranscriptStore((s) => s.exportTranscript)
  const nickname = useRoomStore((s) => s.nickname)
  const containerRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<{
    continuous: boolean
    interimResults: boolean
    lang: string
    start(): void
    abort(): void
    onresult: (event: { resultIndex: number; results: SpeechRecognitionResult[] }) => void
    onerror: (event: { error: string }) => void
    onend: () => void
  } | null>(null)

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || (window as unknown as { webkitSpeechRecognition: typeof window.SpeechRecognition }).webkitSpeechRecognition

    if (!SpeechRecognition) {
      console.warn('浏览器不支持语音识别')
      return
    }

    recognitionRef.current = new SpeechRecognition()
    recognitionRef.current.continuous = true
    recognitionRef.current.interimResults = true
    recognitionRef.current.lang = 'zh-CN'

    recognitionRef.current.onresult = (event) => {
      let interimTranscript = ''
      let finalTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }

      if (finalTranscript) {
        updateCurrentText(finalTranscript, true)
      } else if (interimTranscript) {
        updateCurrentText(interimTranscript, false)
      }
    }

    recognitionRef.current.onerror = (event) => {
      console.error('语音识别错误:', event.error)
      if (event.error === 'not-allowed') {
        stopTranscription()
      }
    }

    recognitionRef.current.onend = () => {
      if (isTranscribing && recognitionRef.current) {
        recognitionRef.current.start()
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [updateCurrentText, stopTranscription, isTranscribing])

  useEffect(() => {
    if (isTranscribing && recognitionRef.current) {
      recognitionRef.current.start()
    } else if (!isTranscribing && recognitionRef.current) {
      recognitionRef.current.abort()
    }
  }, [isTranscribing])

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [entries, currentText])

  const handleExport = () => {
    const transcript = exportTranscript()
    const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `会议记录_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="p-4 border-b border-slate-700">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-slate-300 text-sm font-medium">会议记录</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={clearTranscript}
            className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
          >
            清空
          </button>
          <button
            onClick={handleExport}
            className="text-xs text-sky-400 hover:text-sky-300 transition-colors"
          >
            导出
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={isTranscribing ? stopTranscription : startTranscription}
          className={`px-3 py-1.5 text-xs rounded-full transition-all ${
            isTranscribing
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
              : 'bg-sky-500/20 text-sky-400 hover:bg-sky-500/30'
          }`}
        >
          {isTranscribing ? (
            <>
              <span className="inline-block w-2 h-2 rounded-full bg-red-400 animate-pulse mr-1" />
              正在转录
            </>
          ) : (
            '开始转录'
          )}
        </button>
        <span className="text-xs text-slate-500">
          当前发言人: {nickname || '我'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="h-48 overflow-y-auto space-y-2 text-sm"
      >
        {entries.map((entry) => (
          <div key={entry.id} className="flex gap-2">
            <span className="text-slate-500 text-xs shrink-0">
              {new Date(entry.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
            <span className="text-sky-400 shrink-0">{entry.userName}:</span>
            <span className="text-slate-300 break-words">{entry.text}</span>
          </div>
        ))}

        {currentText && (
          <div className="flex gap-2">
            <span className="text-slate-500 text-xs shrink-0">
              {new Date().toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
            <span className="text-sky-400 shrink-0">{nickname || '我'}:</span>
            <span className="text-slate-300 break-words italic">
              {currentText}
              <span className="inline-block w-1 h-4 bg-sky-400 ml-0.5 animate-pulse" />
            </span>
          </div>
        )}

        {entries.length === 0 && !currentText && (
          <div className="text-slate-500 text-xs text-center py-4">
            点击「开始转录」开始语音转文字
          </div>
        )}
      </div>
    </div>
  )
}