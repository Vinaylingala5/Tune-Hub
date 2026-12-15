import { useEffect, useState } from 'react'

interface Props { label: string; file: File | null; onChange: (f: File | null) => void }

const MAX = 5 * 1024 * 1024

export default function CoverPicker({ label, file, onChange }: Props) {
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) { setPreview(null); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function pick(f: File | null) {
    setError('')
    if (f && f.size > MAX) { setError('Image is too large (max 5 MB)'); return }
    onChange(f)
  }

  return (
    <div className="cover-picker">
      <label className="cover-drop">
        {preview ? <img src={preview} alt="Cover preview" /> : <span>🖼<br />Add cover</span>}
        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      </label>
      <div className="cover-side">
        <strong>{label}</strong>
        <span className="muted small">JPG, PNG or WebP · max 5 MB · square images look best</span>
        {file && <button type="button" className="btn ghost" onClick={() => onChange(null)}>Remove</button>}
        {error && <span className="error small">{error}</span>}
      </div>
    </div>
  )
}
