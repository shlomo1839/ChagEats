import { useContext } from 'react'
import { RecipesContext } from './recipesContext'

export function useRecipes() {
  return useContext(RecipesContext)
}
