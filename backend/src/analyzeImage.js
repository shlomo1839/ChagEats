import { GoogleGenerativeAI } from '@google/generative-ai'

function normalizeRecipe(raw) {
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  const ingredients = Array.isArray(raw.ingredients)
    ? raw.ingredients.map((x) => String(x).trim()).filter(Boolean)
    : []
  const instructions = Array.isArray(raw.instructions)
    ? raw.instructions.map((x) => String(x).trim()).filter(Boolean)
    : []
  let categories = Array.isArray(raw.categories)
    ? raw.categories.map((x) => String(x).trim()).filter(Boolean)
    : []
  categories = [...new Set(categories)].slice(0, 6)
  return { name, ingredients, instructions, categories }
}

function validateShape(r) {
  if (!r.name) return 'חסר שם מתכון'
  // We no longer throw errors if ingredients or instructions are missing.
  // The user can edit the draft in the frontend.
  return null
}

export async function extractRecipeFromImage(buffer, mimeType, knownCategories) {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('חסר מפתח API של Gemini בקובץ .env')
    err.code = 'GEMINI_MISSING_KEY'
    throw err
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  })

  const base64Data = buffer.toString('base64')
  const imagePart = {
    inlineData: {
      data: base64Data,
      mimeType,
    },
  }

  const prompt = `
אתה עוזר וירטואלי מומחה באפייה ובישול.
מוצגת בפניך תמונה של מתכון. התמונה יכולה להיות סטורי באינסטגרם, צילום מספר או מסך חלקי.
אנא חלץ את המידע מהתמונה והחזר אותו במבנה JSON בלבד!

ה-JSON חייב לכלול בדיוק את השדות הבאים:
- "name": שם המתכון (מחרוזת). אם לא מפורש, המצא שם קצר והגיוני על בסיס התמונה.
- "ingredients": רשימת המצרכים (מערך של מחרוזות). אם אין מצרכים ברורים, החזר מערך ריק.
- "instructions": רשימת שלבי ההכנה (מערך של מחרוזות). חפש כל טקסט שמתאר את תהליך ההכנה. אם לא כתוב כלום על אופן ההכנה, החזר מערך ריק.
- "categories": רשימה של עד 6 קטגוריות מתאימות למתכון (מערך של מחרוזות). קטגוריות מוכרות קיימות שכדאי להשתמש בהן אם מתאים: ${knownCategories.join(', ')}.

הקפד לא להוסיף שום טקסט מחוץ לאובייקט ה-JSON. אל תשתמש בבלוק קוד (Markdown) שעוטף את ה-JSON. רק JSON טהור.
`

  let parsed
  try {
    const result = await model.generateContent([prompt, imagePart])
    let responseText = result.response.text()
    
    // Strip markdown formatting if Gemini still includes it
    responseText = responseText.replace(/^```(json)?\s*/i, '').replace(/\s*```$/i, '').trim()
    
    parsed = JSON.parse(responseText)
  } catch (e) {
    console.error('Gemini error:', e)
    const errorDetail = e.message || ''
    const err = new Error(`שגיאה בניתוח התמונה: ${errorDetail}`)
    err.code = 'GEMINI_FAILED'
    throw err
  }

  const normalized = normalizeRecipe(parsed)
  const validationError = validateShape(normalized)
  
  if (validationError) {
    const err = new Error(validationError)
    err.code = 'INVALID_SHAPE'
    throw err
  }

  return normalized
}
