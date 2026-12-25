import { Loader2, Save, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface SaveBarProps {
  isSaving: boolean
  onDiscard: () => void
  onSave: () => void
}

export function SaveBar({ isSaving, onDiscard, onSave }: SaveBarProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-6 py-3 z-50">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <p className="text-sm text-amber-400 font-medium">You have unsaved changes</p>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onDiscard}>
            <Undo2 className="h-4 w-4 mr-2" />
            Discard
          </Button>
          <Button size="sm" onClick={onSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </div>
  )
}
