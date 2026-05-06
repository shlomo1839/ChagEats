import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_PATH = path.join(__dirname, '..', '..', 'data', 'recipes.json')

export async function readRecipes() {
  const raw = await fs.readFile(DATA_PATH, 'utf8')
  return JSON.parse(raw)
}

export async function writeRecipes(recipes) {
  await fs.writeFile(DATA_PATH, JSON.stringify(recipes, null, 2), 'utf8')
}

export function nextRecipeId(recipes) {
  const max = recipes.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0)
  return max + 1
}

export function deriveCategories(recipes) {
  return [...new Set(recipes.flatMap((r) => r.categories || []))].sort((a, b) =>
    a.localeCompare(b, 'he')
  )
}
