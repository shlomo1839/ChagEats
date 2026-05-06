export function deriveCategories(recipes) {
  return [...new Set(recipes.flatMap((r) => r.categories || []))].sort((a, b) =>
    a.localeCompare(b, 'he')
  )
}

export function findRecipeByName(recipes, query) {
  const q = query.trim()
  if (!q) return null
  const normalized = (s) => s.replace(/\s+/g, ' ').trim()
  const nq = normalized(q)
  const exact = recipes.find((r) => normalized(r.name) === nq)
  if (exact) return exact
  return recipes.find((r) => normalized(r.name).includes(nq)) ?? null
}

export function getRecipesByCategory(recipes, category) {
  return recipes.filter((r) => r.categories.includes(category))
}

export function getRecipeById(recipes, id) {
  const n = Number(id)
  return recipes.find((r) => r.id === n) ?? null
}
