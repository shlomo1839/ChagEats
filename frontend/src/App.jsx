import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RecipesProvider } from './context/RecipesProvider'
import WelcomePage from './pages/WelcomePage'
import SearchPage from './pages/SearchPage'
import CategoryPage from './pages/CategoryPage'
import RecipePage from './pages/RecipePage'
import UploadPage from './pages/UploadPage'
import './recipe-ui.css'

export default function App() {
  return (
    <BrowserRouter>
      <RecipesProvider>
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/category/:categoryName" element={<CategoryPage />} />
          <Route path="/recipe/:id" element={<RecipePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RecipesProvider>
    </BrowserRouter>
  )
}
