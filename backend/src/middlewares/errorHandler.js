import multer from 'multer'

export function errorHandler(err, _req, res, _next) {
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
}
