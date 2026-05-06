import { createContext } from 'react'

export const RecipesContext = createContext({
  recipes: [],
  loading: true,
  reload: async () => {},
})
