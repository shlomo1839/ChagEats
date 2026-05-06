import { useCallback, useEffect, useState } from 'react'
import fallbackRecipes from '../data/recipes.js'
import { RecipesContext } from './recipesContext'

async function fetchRecipesOrFallback() {
  try {
    const r = await fetch('/api/recipes')
    if (!r.ok) throw new Error('fetch failed')
    const data = await r.json()
    if (!Array.isArray(data)) throw new Error('invalid payload')
    return data
  } catch {
    return fallbackRecipes
  }
}

export function RecipesProvider({ children }) {
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    setLoading(true)
    const data = await fetchRecipesOrFallback()
    setRecipes(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const data = await fetchRecipesOrFallback()
      if (!cancelled) {
        setRecipes(data)
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <RecipesContext.Provider value={{ recipes, loading, reload }}>
      {children}
    </RecipesContext.Provider>
  )
}
