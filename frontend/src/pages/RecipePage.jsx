import { useState, useRef, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { useRecipes } from '../context/useRecipes'
import { getRecipeById } from '../data/recipeQueries'

export default function RecipePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { recipes, loading, reload } = useRecipes()
  const recipe = !loading && id ? getRecipeById(recipes, id) : null
  const [imgFailed, setImgFailed] = useState(false)

  const [isEditing, setIsEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  
  const [draftName, setDraftName] = useState('')
  const [draftIngredients, setDraftIngredients] = useState('')
  const [draftInstructions, setDraftInstructions] = useState('')
  const [draftCategories, setDraftCategories] = useState('')
  const [newImageFile, setNewImageFile] = useState(null)
  const [newImagePreview, setNewImagePreview] = useState('')
  
  const imageInputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (newImagePreview) URL.revokeObjectURL(newImagePreview)
    }
  }, [newImagePreview])

  const startEditing = () => {
    setDraftName(recipe.name || '')
    setDraftIngredients((recipe.ingredients || []).join('\n'))
    setDraftInstructions((recipe.instructions || []).join('\n\n'))
    setDraftCategories((recipe.categories || []).join(', '))
    setNewImageFile(null)
    setNewImagePreview('')
    setErr('')
    setIsEditing(true)
  }

  const pickFile = (f) => {
    if (!f || !/^image\//.test(f.type)) {
      setErr('נא לבחור קובץ תמונה תקין')
      return
    }
    setErr('')
    setNewImageFile(f)
    setNewImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(f)
    })
  }

  const saveChanges = async () => {
    if (!draftName.trim()) {
      setErr('חובה להזין שם למתכון')
      return
    }

    setBusy(true)
    setErr('')
    try {
      const fd = new FormData()
      if (newImageFile) {
        fd.append('image', newImageFile)
      }
      fd.append('name', draftName.trim())
      fd.append('ingredients', JSON.stringify(draftIngredients.split('\n').map(x => x.trim()).filter(Boolean)))
      fd.append('instructions', JSON.stringify(draftInstructions.split('\n\n').map(x => x.trim()).filter(Boolean)))
      fd.append('categories', JSON.stringify(draftCategories.split(',').map(x => x.trim()).filter(Boolean)))

      const r = await fetch(`/api/recipes/${recipe.id}`, {
        method: 'PUT',
        body: fd,
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) {
        setErr(data.error || 'שמירת השינויים נכשלה')
        return
      }
      await reload()
      setIsEditing(false)
    } catch {
      setErr('אין חיבור לשרת או שהבקשה נכשלה')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק את המתכון לצמיתות?')) {
      return
    }
    setBusy(true)
    setErr('')
    try {
      const r = await fetch(`/api/recipes/${recipe.id}`, {
        method: 'DELETE',
      })
      if (!r.ok) {
        const data = await r.json().catch(() => ({}))
        setErr(data.error || 'מחיקת המתכון נכשלה')
        setBusy(false)
        return
      }
      await reload()
      navigate('/search')
    } catch {
      setErr('אין חיבור לשרת או שהבקשה נכשלה')
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="shell shell--pad">
        <p className="empty-hint">טוען…</p>
      </div>
    )
  }

  if (!recipe) {
    return (
      <div className="shell shell--pad">
        <p className="empty-hint">המתכון לא נמצא.</p>
        <Link className="shell__back" to="/search">
          חזרה לחיפוש
        </Link>
      </div>
    )
  }

  const imgSrc = newImagePreview || (recipe.image ? (recipe.image.startsWith('http') ? recipe.image : `/${recipe.image}`) : '')

  if (isEditing) {
    return (
      <div className="shell shell--pad">
        <header className="shell__head">
          <button className="shell__back" onClick={() => setIsEditing(false)} disabled={busy}>
            ביטול
          </button>
          <h1 className="shell__title">עריכת המתכון</h1>
        </header>

        <div className="edit-form" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.25rem' }}>תמונה</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {imgSrc && <img src={imgSrc} alt="Preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }} />}
              <button type="button" className="btn btn--ghost" onClick={() => imageInputRef.current?.click()} disabled={busy}>
                החלף תמונה
              </button>
            </div>
            <input 
              ref={imageInputRef}
              type="file" 
              accept="image/*" 
              style={{ display: 'none' }} 
              onChange={e => pickFile(e.target.files?.[0])}
            />
          </div>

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
            <button type="button" className="btn btn--primary" onClick={saveChanges} disabled={busy || !draftName}>
              {busy ? 'שומר...' : 'שמירת שינויים'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="shell shell--pad recipe-detail">
      <header className="recipe-detail__head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Link className="shell__back" to="/search">
            חזרה לחיפוש
          </Link>
          <h1 className="recipe-detail__title">{recipe.name}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn--ghost" onClick={handleDelete} disabled={busy} style={{ padding: '0.25rem 0.75rem', fontSize: '0.9rem', color: '#ff4d4f' }}>
            מחק מתכון
          </button>
          <button className="btn btn--ghost" onClick={startEditing} disabled={busy} style={{ padding: '0.25rem 0.75rem', fontSize: '0.9rem' }}>
            ערוך מתכון
          </button>
        </div>
      </header>

      <div className="recipe-detail__hero">
        {imgSrc && !imgFailed ? (
          <img
            className="recipe-detail__img"
            src={imgSrc}
            alt=""
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="recipe-detail__img recipe-detail__img--ph" aria-hidden />
        )}
      </div>

      <section className="recipe-block" aria-labelledby="ing-label">
        <h2 id="ing-label" className="recipe-block__h">
          מצרכים
        </h2>
        <ul className="recipe-ingredients">
          {recipe.ingredients.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="recipe-block" aria-labelledby="steps-label">
        <h2 id="steps-label" className="recipe-block__h">
          שלבי הכנה
        </h2>
        <ol className="recipe-steps">
          {recipe.instructions.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  )
}
