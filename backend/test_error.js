import 'dotenv/config'
import { GoogleGenerativeAI } from '@google/generative-ai'

async function test() {
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
    const model = genAI.getGenerativeModel({
      model: 'gemini-flash-latest',
      generationConfig: {
        responseMimeType: 'application/json',
      },
    })

    const base64Data = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: 'image/png',
      },
    }

    const prompt = 'Return JSON: {"ok": true}'
    const result = await model.generateContent([prompt, imagePart])
    console.log(result.response.text())
  } catch (e) {
    console.error(e)
  }
}

test()
