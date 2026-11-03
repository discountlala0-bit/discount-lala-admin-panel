import { useRef, useState } from 'react'
import { uploadMedia } from '@/api/upload'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { ImageIcon, Video, Loader2, X, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'

export function isVideoUrl(url) {
  if (!url || typeof url !== 'string') return false
  const clean = url.toLowerCase().split('?')[0]
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.avi') ||
    clean.endsWith('.mkv') ||
    clean.endsWith('.m4v') ||
    url.includes('/video/upload/')
  )
}

export default function MediaUpload({
  label = 'Media (Image or Video)',
  value,
  mediaType = 'image',
  onChange,
  onMediaTypeChange,
}) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [showUrlInput, setShowUrlInput] = useState(false)

  const isVideo = mediaType === 'video' || isVideoUrl(value)

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadMedia(file)
      const detectedType = res.mediaType === 'video' || file.type.startsWith('video/') ? 'video' : 'image'
      onChange(res.url)
      if (onMediaTypeChange) onMediaTypeChange(detectedType)
      toast.success(detectedType === 'video' ? 'Video uploaded successfully' : 'Image uploaded successfully')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Media upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleManualUrl = (url) => {
    onChange(url)
    if (onMediaTypeChange) {
      onMediaTypeChange(isVideoUrl(url) ? 'video' : 'image')
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        {value && (
          <Badge variant="secondary" className="text-[11px] gap-1 font-medium">
            {isVideo ? <Video className="h-3 w-3 text-primary" /> : <ImageIcon className="h-3 w-3 text-primary" />}
            {isVideo ? 'Video' : 'Image'}
          </Badge>
        )}
      </div>

      {value ? (
        <div className="relative w-full rounded-md overflow-hidden border bg-muted/60 max-h-52 flex items-center justify-center">
          {isVideo ? (
            <video
              src={value}
              controls
              className="max-h-52 w-full object-contain bg-black rounded"
            />
          ) : (
            <img
              src={value}
              alt="preview"
              className="max-h-52 w-full object-contain"
            />
          )}
          <button
            type="button"
            onClick={() => {
              onChange('')
              if (onMediaTypeChange) onMediaTypeChange('image')
            }}
            className="absolute top-2 right-2 bg-background/80 rounded-full p-1 hover:bg-background shadow"
            title="Remove media"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleFile}
      />

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex-1"
        >
          {uploading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              {value ? 'Replace File' : 'Upload Image / Video'}
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-xs text-muted-foreground"
        >
          {showUrlInput ? 'Hide URL' : 'Paste URL'}
        </Button>
      </div>

      {showUrlInput && (
        <Input
          placeholder="https://... (direct image or video URL)"
          value={value}
          onChange={(e) => handleManualUrl(e.target.value)}
          className="text-xs mt-1"
        />
      )}
    </div>
  )
}

