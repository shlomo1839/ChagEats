import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const HOME_IMAGES = ['/home.jpg', '/home.png', '/home.webp', '/home.jpeg']

export default function WelcomePage() {
  const navigate = useNavigate()
  const [imgIndex, setImgIndex] = useState(0)
  const src = HOME_IMAGES[imgIndex]

  const onImgError = useCallback(() => {
    setImgIndex((i) => Math.min(i + 1, HOME_IMAGES.length))
  }, [])

  const hasImage = imgIndex < HOME_IMAGES.length

  return (
    <div className="welcome">
      {hasImage ? (
        <img
          className="welcome__photo"
          src={src}
          alt=""
          decoding="async"
          onError={onImgError}
        />
      ) : null}
      <div className="welcome__scrim" aria-hidden />
      <div className="welcome__inner">
        <div className="welcome__actions">
          <button type="button" className="welcome__cta" onClick={() => navigate('/search')}>
            חיפוש
          </button>
          <button type="button" className="welcome__cta welcome__cta--secondary" onClick={() => navigate('/upload')}>
            העלאת מתכון
          </button>
        </div>
      </div>
    </div>
  )
}
