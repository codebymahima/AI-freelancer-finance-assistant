
import { GoogleGenAI } from '@google/genai'

const financePrompt = (question) => `
You are an experienced freelance finance advisor helping freelancers,
web developers, designers, and consultants.

Answer clearly, practically, and specifically.

Rules:
- Always respond in English.
- Keep the answer under 180 words.
- Use short bullet points.
- Do not assume project scope, hours, country, or market.
- Mention assumptions when information is missing.
- Give realistic pricing guidance when relevant.
- Mention risks, costs, or trade-offs.
- Do not present legal or tax advice as final truth.
- End with one practical recommendation.

Question:
${question}
`

async function askOpenRouter(question) {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY

  if (!apiKey) {
    throw new Error('OpenRouter API key is missing.')
  }

  const response = await fetch(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-OpenRouter-Title': 'FreelanceAI Finance Assistant'
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        messages: [
          {
            role: 'system',
            content: 'You are a professional freelance finance advisor. Respond directly using concise bullet points. Provide only the final answer.'
          },
          {
            role: 'user',
            content: financePrompt(question)
          }
        ],
        max_tokens: 300
      })
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data?.error?.message || `OpenRouter error: ${response.status}`)
  }

  const answer = data?.choices?.[0]?.message?.content

  if (!answer?.trim()) {
    throw new Error('OpenRouter returned an empty response.')
  }

  return answer
}

async function askGemini(question) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY

  if (!apiKey) {
    throw new Error('Gemini API key is missing.')
  }

  const ai = new GoogleGenAI({ apiKey })

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: financePrompt(question)
  })

  if (!response.text?.trim()) {
    throw new Error('Gemini returned an empty response.')
  }

  return response.text
}

export async function askFinanceAssistant(question) {
  try {
    return await askOpenRouter(question)
  } catch (openRouterError) {
    console.error('OpenRouter failed:', openRouterError)

    try {
      return await askGemini(question)
    } catch (geminiError) {
      console.error('Gemini failed:', geminiError)

      throw new Error(
        `Both AI providers failed. OpenRouter: ${openRouterError.message}. Gemini: ${geminiError.message}`
      )
    }
  }
}
