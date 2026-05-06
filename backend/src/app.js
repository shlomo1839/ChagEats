import cors from 'cors'
import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import recipeRoutes from './routes/recipeRoutes.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { getHealth } from './controllers/recipeController.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads')

const app = express()

app.use(cors({ origin: true }))
app.use(express.json({ limit: '1mb' }))
app.use('/uploads', express.static(UPLOAD_DIR))

app.get('/api/health', getHealth)
app.use('/api/recipes', recipeRoutes)

app.use(errorHandler)

export default app
