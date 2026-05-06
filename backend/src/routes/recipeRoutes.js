import express from 'express'
import { upload } from '../middlewares/upload.js'
import {
  getAllRecipes,
  getCategories,
  analyzeRecipeImage,
  createRecipe,
  updateRecipe,
  deleteRecipe
} from '../controllers/recipeController.js'

const router = express.Router()

router.get('/', getAllRecipes)
router.get('/categories', getCategories)
router.post('/from-image', upload.single('image'), analyzeRecipeImage)
router.post('/', createRecipe)
router.put('/:id', upload.single('image'), updateRecipe)
router.delete('/:id', deleteRecipe)

export default router
