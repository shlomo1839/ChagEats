import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useRecipes } from '../context/useRecipes'

export default function UploadPage() {
  const navigate = useNavigate()
  const { reload } = useRecipes()
  const inputRef = useRef(null)
  
  // Image upload state
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // Draft state (after image analysis)
  const [draftRecipe, setDraftRecipe] = useState(null)
  
  // Form state for the draft
  const [draftName, setDraftName] = useState('')
  const [draftIngredients, setDraftIngredients] = useState('')
  const [draftInstructions, setDraftInstructions] = useState('')
  const [draftCategories, setDraftCategories] = useState('')

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const pickFile = useCallback((f) => {
    if (!f || !/^image\//.test(f.type)) {
      setErr('נא לבחור קובץ תמונה')
      return
    }
    setErr('')
    setFile(f)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(f)
    })
  }, [])

  const onDrop = useCallback(
    (e) => {
      e.preventDefault()
      setDragOver(false)
      const f = e.dataTransfer?.files?.[0]
      pickFile(f)
    },
    [pickFile]
  )

  async function uploadImage() {
    if (!file) {
      setErr('בחרו תמונה לפני השליחה')
      return
    }
    setBusy(true)
    setErr('')
    const fd = new FormData()
    fd.append('image', file)
    try {
      const r = await fetch('/api/recipes/from-image', {
        method: 'POST',
        body: fd,
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) {
        setErr(data.error || 'העלאה נכשלה')
        return
      }
      
      // Setup draft state
      setDraftRecipe(data)
      setDraftName(data.name || '')
      setDraftIngredients((data.ingredients || []).join('\n'))
      setDraftInstructions((data.instructions || []).join('\n\n'))
      setDraftCategories((data.categories || []).join(', '))
      
    } catch {
      setErr('אין חיבור לשרת או שהבקשה נכשלה')
    } finally {
      setBusy(false)
    }
  }

  async function saveDraft() {
    setBusy(true)
    setErr('')
    try {
      const payload = {
        name: draftName,
        ingredients: draftIngredients.split('\n').map(x => x.trim()).filter(Boolean),
        instructions: draftInstructions.split('\n\n').map(x => x.trim()).filter(Boolean),
        categories: draftCategories.split(',').map(x => x.trim()).filter(Boolean),
        image: draftRecipe.image
      }

      const r = await fetch('/api/recipes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const data = await r.json().catch(() => ({}))
      if (!r.ok) {
        setErr(data.error || 'שמירת המתכון נכשלה')
        return
      }

      await reload()
      navigate(`/recipe/${data.id}`)
    } catch {
      setErr('אין חיבור לשרת או שהשמירה נכשלה')
    } finally {
      setBusy(false)
    }
  }

  if (draftRecipe) {
    // Render the Review & Edit form
    return (
      <div className="shell shell--pad">
        <header className="shell__head">
          <button className="shell__back" onClick={() => setDraftRecipe(null)}>
            חזרה
          </button>
          <h1 className="shell__title">עריכת המתכון</h1>
          <p className="shell__sub">
            עברו על הפרטים שחולצו מהתמונה והשלימו מה שחסר לפני השמירה.
          </p>
        </header>

        <div className="edit-form" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.25rem' }}>שם המתכון</label>
            <input 
              type="text" 
              value={draftName} 
              onChange={e => setDraftName(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.25rem' }}>מצרכים (כל מצרך בשורה נפרדת)</label>
            <textarea 
              value={draftIngredients} 
              onChange={e => setDraftIngredients(e.target.value)}
              rows={5}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.25rem' }}>אופן ההכנה (הפרידו שלבים בעזרת שורה ריקה)</label>
            <textarea 
              value={draftInstructions} 
              onChange={e => setDraftInstructions(e.target.value)}
              rows={8}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.25rem' }}>קטגוריות (מופרדות בפסיק)</label>
            <input 
              type="text" 
              value={draftCategories} 
              onChange={e => setDraftCategories(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>

          {err && <p className="search-form__msg" style={{ color: 'red' }}>{err}</p>}

          <div className="upload-actions" style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn--ghost" onClick={() => setDraftRecipe(null)} disabled={busy}>
              ביטול
            </button>
            <button type="button" className="btn btn--primary" onClick={saveDraft} disabled={busy || !draftName}>
              {busy ? 'שומר...' : 'שמירת מתכון'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Render the original Upload view
  return (
    <div className="shell shell--pad">
      <header className="shell__head">
        <Link className="shell__back" to="/">
          כניסה
        </Link>
        <h1 className="shell__title">העלאת מתכון מתמונה</h1>
        <p className="shell__sub">
          גררו לכאן צילום של מתכון, סטורי או צילום מסך. אנחנו נחלץ את מה שאפשר, ואתם תוכלו לתקן לפני השמירה.
        </p>
      </header>

      <input
        ref={inputRef}
        type="file"
        className="visually-hidden"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => pickFile(e.target.files?.[0])}
      />

      <div
        className={`dropzone ${dragOver ? 'dropzone--active' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {previewUrl ? (
          <img className="dropzone__preview" src={previewUrl} alt="" />
        ) : (
          <div className="dropzone__placeholder">
            <span className="dropzone__hint">גרירת תמונה לכאן</span>
            <span className="dropzone__hint dropzone__hint--muted">או לחיצה לבחירה</span>
          </div>
        )}
      </div>

      {err ? <p className="search-form__msg" style={{ color: 'red' }}>{err}</p> : null}

      <div className="upload-actions">
        <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => inputRef.current?.click()}>
          בחירת קובץ
        </button>
        <button type="button" className="btn btn--primary" disabled={busy || !file} onClick={uploadImage}>
          {busy ? 'מנתח תמונה...' : 'המשך לעריכה'}
        </button>
      </div>
    </div>
  )
}
