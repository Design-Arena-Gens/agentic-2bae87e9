import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const audioFile = formData.get('audio') as File
    const sourceLang = formData.get('sourceLang') as string
    const targetLang = formData.get('targetLang') as string
    const apiKey = formData.get('apiKey') as string

    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      )
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: 'No API key provided' },
        { status: 400 }
      )
    }

    const openai = new OpenAI({ apiKey })

    // Convert File to Buffer for OpenAI API
    const bytes = await audioFile.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Create a File-like object for OpenAI
    const file = new File([buffer], audioFile.name, { type: audioFile.type })

    // Step 1: Transcribe audio using Whisper
    console.log('Transcribing audio...')
    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: 'whisper-1',
      language: sourceLang,
    })

    const transcribedText = transcription.text

    // Step 2: Translate text using ChatGPT
    console.log('Translating text...')
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are a professional translator. Translate the following text from ${getLanguageName(sourceLang)} to ${getLanguageName(targetLang)}. Provide only the translation without any additional explanation.`,
        },
        {
          role: 'user',
          content: transcribedText,
        },
      ],
    })

    const translatedText = completion.choices[0]?.message?.content || ''

    return NextResponse.json({
      transcription: transcribedText,
      translation: translatedText,
    })
  } catch (error: any) {
    console.error('Translation error:', error)
    return NextResponse.json(
      { error: error.message || 'Translation failed' },
      { status: 500 }
    )
  }
}

function getLanguageName(code: string): string {
  const languages: { [key: string]: string } = {
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    it: 'Italian',
    pt: 'Portuguese',
    ru: 'Russian',
    ja: 'Japanese',
    ko: 'Korean',
    zh: 'Chinese',
    ar: 'Arabic',
    hi: 'Hindi',
    tr: 'Turkish',
    nl: 'Dutch',
    pl: 'Polish',
    sv: 'Swedish',
    da: 'Danish',
    no: 'Norwegian',
    fi: 'Finnish',
  }
  return languages[code] || code
}
