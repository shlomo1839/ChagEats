import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import fs from 'fs/promises'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import { v2 as cloudinary } from 'cloudinary'
import { extractRecipeFromImage } from './analyzeImage.js'
import { deriveCategories, nextRecipeId, readRecipes, writeRecipes } from './recipeStore.js'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'chageats_recipes' },
      (error, result) => {
        if (error) return reject(error)
        resolve(result)
      }
    )
    stream.end(buffer)
  })
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads')

const app = express()
const PORT = Number(process.env.PORT) || 5000

app.use(cors({ origin: true }))
app.use(express.json({ limit: '1mb' }))
app.use('/uploads', express.static(UPLOAD_DIR))

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const ok = /^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.mimetype)
    if (!ok) {
      cb(new Error('INVALID_IMAGE_TYPE'))
      return
    }
    cb(null, true)
  },
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/recipes', async (_req, res) => {
  try {
    const recipes = await readRecipes()
    res.json(recipes)
  } catch (e) {
    res.status(500).json({ error: 'קריאת מתכונים נכשלה' })
  }
})

app.get('/api/categories', async (_req, res) => {
  try {
    const recipes = await readRecipes()
    res.json(deriveCategories(recipes))
  } catch {
    res.status(500).json({ error: 'קריאת קטגוריות נכשלה' })
  }
})

app.post('/api/recipes/from-image', upload.single('image'), async (req, res) => {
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
      if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
        const result = await uploadToCloudinary(req.file.buffer)
        image = result.secure_url
      } else {
        const id = Date.now().toString()
        const ext = mimeToExt(req.file.mimetype)
        const filename = `draft-${id}${ext}`
        const diskPath = path.join(UPLOAD_DIR, filename)

        await fs.mkdir(UPLOAD_DIR, { recursive: true })
        await fs.writeFile(diskPath, req.file.buffer)
        image = `uploads/${filename}`
      }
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
    if (e instanceof multer.MulterError) {
      if (e.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'הקובץ גדול מדי' })
        return
      }
      res.status(400).json({ error: 'סוג קובץ לא נתמך' })
      return
    }
    res.status(422).json({ error: e?.message || 'ניתוח התמונה נכשל' })
  }
})

app.post('/api/recipes', async (req, res) => {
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
})

app.put('/api/recipes/:id', upload.single('image'), async (req, res) => {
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
      if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
        const result = await uploadToCloudinary(req.file.buffer)
        newImage = result.secure_url
      } else {
        const fileId = Date.now().toString()
        const ext = mimeToExt(req.file.mimetype)
        const filename = `recipe-${fileId}${ext}`
        const diskPath = path.join(UPLOAD_DIR, filename)

        await fs.mkdir(UPLOAD_DIR, { recursive: true })
        await fs.writeFile(diskPath, req.file.buffer)
        newImage = `uploads/${filename}`
      }
    }

    const { name, categories, ingredients, instructions } = req.body
    
    const parseField = (val) => {
      if (!val) return []
      if (Array.isArray(val)) return val
      try {
        return JSON.parse(val)
      } catch {
        return []
      }
    }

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
})

app.delete('/api/recipes/:id', async (req, res) => {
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
})

function mimeToExt(mime) {
  const m = String(mime).toLowerCase()
  if (m.includes('png')) return '.png'
  if (m.includes('webp')) return '.webp'
  if (m.includes('gif')) return '.gif'
  return '.jpg'
}

app.use((err, _req, res, _next) => {
  if (err?.message === 'INVALID_IMAGE_TYPE') {
    res.status(400).json({ error: 'נא להעלות תמונה (JPEG, PNG, WebP או GIF)' })
    return
  }
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'הקובץ גדול מדי' })
    return
  }
  console.error(err)
  res.status(500).json({ error: 'שגיאת שרת' })
})

app.listen(PORT, () => {
  console.log(`ChagEats API http://localhost:${PORT}`)
})
