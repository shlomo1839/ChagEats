import { readRecipes, writeRecipes, nextRecipeId, deriveCategories } from '../services/recipeService.js'
import { extractRecipeFromImage } from '../services/imageAnalysisService.js'
import { saveImage } from '../services/imageStorageService.js'

export async function getHealth(_req, res) {
  res.json({ ok: true })
}

export async function getAllRecipes(_req, res) {
  try {
    const recipes = await readRecipes()
    res.json(recipes)
  } catch (e) {
    res.status(500).json({ error: 'קריאת מתכונים נכשלה' })
  }
}

export async function getCategories(_req, res) {
  try {
    const recipes = await readRecipes()
    res.json(deriveCategories(recipes))
  } catch {
    res.status(500).json({ error: 'קריאת קטגוריות נכשלה' })
  }
}

export async function analyzeRecipeImage(req, res) {
  if (!req.file?.buffer) {
    res.status(400).json({ error: 'נדרשת תמונה בשדה image' })
    return
  }

  try {
    const recipes = await readRecipes()
    const known = deriveCategories(recipes)
    const extracted = await extractRecipeFromImage(
      req.file.buffer,
      req.file.mimetype,
      known
    )

    let image
    try {
      image = await saveImage(req.file.buffer, req.file.mimetype, 'draft')
    } catch (e) {
      console.error('Image upload error:', e)
      return res.status(500).json({ error: 'שמירת התמונה נכשלה' })
    }

    const recipeDraft = {
      name: extracted.name,
      categories: extracted.categories,
      ingredients: extracted.ingredients,
      instructions: extracted.instructions,
      image,
    }

    res.status(200).json(recipeDraft)
  } catch (e) {
    if (e?.code === 'GEMINI_MISSING_KEY') {
      res.status(500).json({ error: e.message })
      return
    }
    if (e?.code === 'GEMINI_FAILED') {
      res.status(502).json({ error: e.message })
      return
    }
    if (e?.code === 'INVALID_SHAPE') {
      res.status(422).json({ error: e.message })
      return
    }
    res.status(422).json({ error: e?.message || 'ניתוח התמונה נכשל' })
  }
}

export async function createRecipe(req, res) {
  try {
    const { name, categories, ingredients, instructions, image } = req.body
    if (!name || !image) {
      return res.status(400).json({ error: 'חסרים נתונים חובה לשמירת המתכון' })
    }

    const recipes = await readRecipes()
    const id = nextRecipeId(recipes)
    
    const recipe = {
      id,
      name: String(name).trim(),
      categories: Array.isArray(categories) ? categories : [],
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      instructions: Array.isArray(instructions) ? instructions : [],
      image: String(image),
    }

    recipes.push(recipe)
    await writeRecipes(recipes)
    
    res.status(201).json(recipe)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'שמירת המתכון נכשלה' })
  }
}

const parseField = (val) => {
  if (!val) return []
  if (Array.isArray(val)) return val
  try {
    return JSON.parse(val)
  } catch {
    return []
  }
}

export async function updateRecipe(req, res) {
  try {
    const { id } = req.params
    const recipes = await readRecipes()
    const recipeIndex = recipes.findIndex((r) => String(r.id) === String(id))
    
    if (recipeIndex === -1) {
      return res.status(404).json({ error: 'המתכון לא נמצא' })
    }

    const currentRecipe = recipes[recipeIndex]

    let newImage = currentRecipe.image
    if (req.file) {
      newImage = await saveImage(req.file.buffer, req.file.mimetype, 'recipe')
    }

    const { name, categories, ingredients, instructions } = req.body
    
    const updatedRecipe = {
      ...currentRecipe,
      name: name ? String(name).trim() : currentRecipe.name,
      categories: req.body.categories ? parseField(categories) : currentRecipe.categories,
      ingredients: req.body.ingredients ? parseField(ingredients) : currentRecipe.ingredients,
      instructions: req.body.instructions ? parseField(instructions) : currentRecipe.instructions,
      image: newImage,
    }

    recipes[recipeIndex] = updatedRecipe
    await writeRecipes(recipes)

    res.status(200).json(updatedRecipe)
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'עדכון המתכון נכשל' })
  }
}

export async function deleteRecipe(req, res) {
  try {
    const { id } = req.params
    const recipes = await readRecipes()
    const recipeIndex = recipes.findIndex((r) => String(r.id) === String(id))
    
    if (recipeIndex === -1) {
      return res.status(404).json({ error: 'המתכון לא נמצא' })
    }

    recipes.splice(recipeIndex, 1)
    await writeRecipes(recipes)

    res.status(200).json({ success: true })
  } catch (e) {
    console.error(e)
    res.status(500).json({ error: 'מחיקת המתכון נכשלה' })
  }
}
