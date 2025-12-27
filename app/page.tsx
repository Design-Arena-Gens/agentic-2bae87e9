'use client'

import { useState, useRef } from 'react'

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'tr', name: 'Turkish' },
  { code: 'nl', name: 'Dutch' },
  { code: 'pl', name: 'Polish' },
  { code: 'sv', name: 'Swedish' },
  { code: 'da', name: 'Danish' },
  { code: 'no', name: 'Norwegian' },
  { code: 'fi', name: 'Finnish' },
]

export default function Home() {
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)
  const [sourceLang, setSourceLang] = useState('en')
  const [targetLang, setTargetLang] = useState('es')
  const [loading, setLoading] = useState(false)
  const [transcription, setTranscription] = useState('')
  const [translation, setTranslation] = useState('')
  const [error, setError] = useState('')
  const [apiKey, setApiKey] = useState('')

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAudioFile(e.target.files[0])
      setRecordedBlob(null)
      setError('')
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setRecordedBlob(blob)
        setAudioFile(null)
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setError('')
    } catch (err) {
      setError('Failed to access microphone. Please grant permission.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const handleTranslate = async () => {
    if (!apiKey) {
      setError('Please enter your OpenAI API key')
      return
    }

    if (!audioFile && !recordedBlob) {
      setError('Please upload an audio file or record audio')
      return
    }

    setLoading(true)
    setError('')
    setTranscription('')
    setTranslation('')

    try {
      const formData = new FormData()

      if (audioFile) {
        formData.append('audio', audioFile)
      } else if (recordedBlob) {
        formData.append('audio', recordedBlob, 'recording.webm')
      }

      formData.append('sourceLang', sourceLang)
      formData.append('targetLang', targetLang)
      formData.append('apiKey', apiKey)

      const response = await fetch('/api/translate', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Translation failed')
      }

      setTranscription(data.transcription)
      setTranslation(data.translation)
    } catch (err: any) {
      setError(err.message || 'An error occurred during translation')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <h1>🎙️ Audio Language Translator</h1>

      <div className="info">
        Enter your OpenAI API key to use this translator. Your key is only used for this session and never stored.
      </div>

      <div className="language-group" style={{ marginBottom: '2rem' }}>
        <label>OpenAI API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-..."
          style={{
            width: '100%',
            padding: '0.75rem',
            border: '2px solid #ddd',
            borderRadius: '8px',
            fontSize: '1rem'
          }}
        />
      </div>

      <div className="language-selector">
        <div className="language-group">
          <label>Source Language</label>
          <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)}>
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>

        <div className="language-group">
          <label>Target Language</label>
          <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="upload-section">
        <div className="file-input-wrapper">
          <input
            type="file"
            id="audio-file"
            className="file-input"
            accept="audio/*"
            onChange={handleFileChange}
          />
          <label htmlFor="audio-file" className={`file-label ${audioFile ? 'has-file' : ''}`}>
            {audioFile ? (
              <>✓ {audioFile.name}</>
            ) : (
              <>📁 Click to upload audio file</>
            )}
          </label>
        </div>
      </div>

      <div className="divider">OR</div>

      <div className="record-section">
        <button
          className={`record-button ${isRecording ? 'stop' : 'start'}`}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={loading}
        >
          {isRecording ? '⏹️ Stop Recording' : recordedBlob ? '🎤 Record Again' : '🎤 Start Recording'}
        </button>
        {recordedBlob && !isRecording && (
          <div className="info" style={{ marginTop: '1rem' }}>
            ✓ Recording ready to translate
          </div>
        )}
      </div>

      {error && <div className="error">{error}</div>}

      <button
        className="translate-button"
        onClick={handleTranslate}
        disabled={loading || (!audioFile && !recordedBlob)}
      >
        {loading ? 'Translating...' : '🌐 Translate Audio'}
      </button>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Processing your audio...</p>
        </div>
      )}

      {transcription && (
        <div className="results">
          <div className="result-box">
            <h3>📝 Original Transcription ({LANGUAGES.find(l => l.code === sourceLang)?.name})</h3>
            <p>{transcription}</p>
          </div>

          {translation && (
            <div className="result-box">
              <h3>🌍 Translation ({LANGUAGES.find(l => l.code === targetLang)?.name})</h3>
              <p>{translation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
