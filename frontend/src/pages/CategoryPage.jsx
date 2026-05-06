import { Link, useParams } from 'react-router-dom'
import { useRecipes } from '../context/useRecipes'
import { getRecipesByCategory } from '../data/recipeQueries'

export default function CategoryPage() {
  const { recipes, loading } = useRecipes()
  const { categoryName } = useParams()
  const name = categoryName ? decodeURIComponent(categoryName) : ''
  const list = name && !loading ? getRecipesByCategory(recipes, name) : []

  return (
    <div className="shell shell--pad">
      <header className="shell__head">
        <Link className="shell__back" to="/search">
          חזרה לחיפוש
        </Link>
        <h1 className="shell__title">{name || 'קטגוריה'}</h1>
        <p className="shell__sub">{loading ? '…' : `${list.length} מתכונים`}</p>
      </header>

      {loading ? (
        <p className="empty-hint">טוען…</p>
      ) : list.length === 0 ? (
        <p className="empty-hint">אין מתכונים בקטגוריה זו.</p>
      ) : (
        <ul className="recipe-list">
          {list.map((r) => (
            <li key={r.id}>
              <Link className="recipe-list__row" to={`/recipe/${r.id}`}>
                <span className="recipe-list__name">{r.name}</span>
                <span className="recipe-list__chev" aria-hidden>
                  ‹
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
