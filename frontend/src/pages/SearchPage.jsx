import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useRecipes } from '../context/useRecipes'
import { deriveCategories, findRecipeByName } from '../data/recipeQueries'

export default function SearchPage() {
  const navigate = useNavigate()
  const { recipes, loading } = useRecipes()
  const [query, setQuery] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)

  const categories = deriveCategories(recipes)

  function runSearch(e) {
    e.preventDefault()
    setNotFound(false)
    const found = findRecipeByName(recipes, query)
    if (found) {
      navigate(`/recipe/${found.id}`)
      return
    }
    setNotFound(true)
  }

  return (
    <div className="shell shell--pad">
      <header className="shell__head">
        <Link className="shell__back" to="/">
          כניסה
        </Link>
        <h1 className="shell__title">חיפוש מתכונים</h1>
        <p className="shell__actions">
          <Link className="shell__inline-link" to="/upload">
            העלאת מתכון מתמונה
          </Link>
        </p>
      </header>

      {loading ? <p className="empty-hint">טוען מתכונים…</p> : null}

      <form className="search-form" onSubmit={runSearch}>
        <label className="visually-hidden" htmlFor="recipe-q">
          שם מתכון
        </label>
        <input
          id="recipe-q"
          className="search-form__input"
          type="search"
          dir="rtl"
          autoComplete="off"
          placeholder="הקלידו שם מתכון…"
          value={query}
          disabled={loading}
          onChange={(e) => {
            setQuery(e.target.value)
            setNotFound(false)
          }}
        />
        <button type="submit" className="btn btn--primary" disabled={loading}>
          חפש
        </button>
      </form>

      {notFound ? <p className="search-form__msg">לא מצאנו מתכון כזה</p> : null}

      <section className="cat-picker" aria-labelledby="cat-heading">
        <h2 id="cat-heading" className="cat-picker__title">
          חיפוש לפי קטגוריה
        </h2>
        <button
          type="button"
          className="cat-picker__toggle"
          aria-expanded={categoriesOpen}
          disabled={loading}
          onClick={() => setCategoriesOpen((o) => !o)}
        >
          {categoriesOpen ? 'סגירת רשימה' : 'הצגת כל הקטגוריות'}
        </button>
        {categoriesOpen ? (
          <ul className="cat-picker__list">
            {categories.map((c) => (
              <li key={c}>
                <Link className="cat-picker__link" to={`/category/${encodeURIComponent(c)}`}>
                  {c}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  )
}
