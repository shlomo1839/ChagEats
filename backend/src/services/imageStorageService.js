import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import { v2 as cloudinary } from 'cloudinary'
import { mimeToExt } from '../middlewares/upload.js'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads')

export async function saveImage(fileBuffer, mimeType, prefix = 'recipe') {
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'chageats_recipes' },
        (error, result) => {
          if (error) return reject(error)
          resolve(result.secure_url)
        }
      )
      stream.end(fileBuffer)
    })
  } else {
    // Local storage fallback
    const id = Date.now().toString()
    const ext = mimeToExt(mimeType)
    const filename = `${prefix}-${id}${ext}`
    const diskPath = path.join(UPLOAD_DIR, filename)

    await fs.mkdir(UPLOAD_DIR, { recursive: true })
    await fs.writeFile(diskPath, fileBuffer)
    return `uploads/${filename}`
  }
}
