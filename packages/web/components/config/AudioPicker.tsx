'use client'

import { useState, useEffect } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Play, Square, Loader2 } from 'lucide-react'
import { ADHAN_OPTIONS } from '@adhan/shared'

// Global audio ref — only one audio plays at a time across all AudioPickers
let globalAudio: HTMLAudioElement | null = null
let globalStopCallback: (() => void) | null = null

interface AudioPickerProps {
  value: string
  onChange: (url: string) => void
}

export function AudioPicker({ value, onChange }: AudioPickerProps) {
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (globalStopCallback === resetState) {
        stopGlobalAudio()
      }
    }
  }, [])

  function resetState() {
    setPlaying(false)
    setLoading(false)
  }

  function stopGlobalAudio() {
    if (globalAudio) {
      globalAudio.pause()
      globalAudio.currentTime = 0
      globalAudio = null
    }
    if (globalStopCallback) {
      globalStopCallback()
      globalStopCallback = null
    }
  }

  function handleSelectChange(newValue: string) {
    onChange(newValue)
    if (playing) stopGlobalAudio()
  }

  function togglePlay() {
    if (playing) {
      stopGlobalAudio()
      return
    }

    const url = value
    if (!url) return

    // Stop any other playing audio first
    stopGlobalAudio()

    const audio = new Audio(url)
    globalAudio = audio
    globalStopCallback = resetState

    setLoading(true)
    audio.addEventListener('canplay', () => {
      setLoading(false)
      setPlaying(true)
      audio.play()
    }, { once: true })

    audio.addEventListener('error', () => {
      setLoading(false)
      setPlaying(false)
    }, { once: true })

    audio.addEventListener('ended', () => {
      setPlaying(false)
      globalAudio = null
      globalStopCallback = null
    }, { once: true })

    audio.load()
  }

  return (
    <div className="flex items-center gap-2">
      <Select value={value} onValueChange={handleSelectChange}>
        <SelectTrigger className="flex-1 bg-secondary">
          <SelectValue placeholder="Select reciter..." />
        </SelectTrigger>
        <SelectContent>
          {ADHAN_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={togglePlay}
        disabled={!value || loading}
        className="shrink-0"
        title={playing ? 'Stop preview' : 'Play preview'}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : playing ? (
          <Square className="h-4 w-4" />
        ) : (
          <Play className="h-4 w-4" />
        )}
      </Button>
    </div>
  )
}
