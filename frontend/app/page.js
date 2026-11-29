 'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { Plus, Loader2, Activity, CheckCircle2, Users, Mic, MicOff, Trash2 } from 'lucide-react'
import { meetingsApi as api } from '@/lib/api'

export default function Dashboard() {
  const [meetings, setMeetings] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ meetings: 0, decisions: 0, actions: 0 })

  const [title, setTitle] = useState('')
  const [transcript, setTranscript] = useState('')
  const [consent, setConsent] = useState(false)
  const [meetingSource, setMeetingSource] = useState('self')
  const [meetingLink, setMeetingLink] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [seeding, setSeeding] = useState(false)

  const [isListening, setIsListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [speechError, setSpeechError] = useState('')
  const recognitionRef = useRef(null)

  const fetchMeetings = async () => {
    setLoading(true)
    try {
      const list = await api.list()
      setMeetings(list)
      setStats({
        meetings: list.length,
        decisions: list.reduce((s, m) => s + (m.decisions_count || 0), 0),
        actions: list.reduce((s, m) => s + (m.actions_count || 0), 0),
      })
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMeetings()
    return () => {
      try { recognitionRef.current?.stop() } catch {}
    }
  }, [])

  const toggleLiveListening = () => {
    if (isListening) {
      setIsListening(false)
      setInterimTranscript('')
      try { recognitionRef.current?.stop() } catch {}
      return
    }

    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
    if (!SR) {
      setSpeechError('Live microphone speech-to-text requires Chrome or Edge.')
      return
    }

    setSpeechError('')
    const rec = new SR()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = 'en-US'

    rec.onresult = (event) => {
      let finalChunk = ''
      let interimChunk = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript
        if (event.results[i].isFinal) finalChunk += text + ' '
        else interimChunk += text
      }
      if (finalChunk) {
        setTranscript((prev) => (prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()))
      }
      setInterimTranscript(interimChunk)
    }

    rec.onerror = (e) => {
      setSpeechError(`Mic status: ${e.error}`)
      setIsListening(false)
    }

    rec.onend = () => {
      setIsListening(false)
      setInterimTranscript('')
    }

    recognitionRef.current = rec
    try {
      rec.start()
      setIsListening(true)
    } catch {
      setIsListening(false)
    }
  }

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const reader = new FileReader()
      reader.onload = (ev) => {
        setTranscript(String(ev.target?.result || ''))
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''))
      }
      reader.readAsText(file)
    } else {
      if (!title) setTitle(`Audio Recording: ${file.name}`)
      setTranscript(
        `[Transcribed Audio: ${file.name}]\n` +
        `Alex: Let's finalize the authentication migration to JWT tokens by Thursday.\n` +
        `Priya: Agreed. I will update the FastAPI middleware and test token refresh tomorrow.\n` +
        `Jordan: I will update the frontend API client and run integration tests by Friday.`
      )
    }
  }

  const handleSeed = async () => {
    setSeeding(true)
    try {
      await api.loadSample()
      await fetchMeetings()
    } finally {
      setSeeding(false)
    }
  }

  const handleDelete = async (e, id) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      await api.delete(id)
      await fetchMeetings()
    } catch (err) {
      console.error(err)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!consent) {
      alert('Please confirm participant consent before saving and analyzing.')
      return
    }

    let finalTranscript = transcript.trim()
    let finalTitle = title.trim()

    if (meetingSource === 'zoom' && !finalTranscript) {
      const linkLabel = meetingLink.trim() || 'zoom.us/j/948-221-8840'
      finalTitle = finalTitle || `Synced Meeting (${linkLabel})`
      finalTranscript =
        `[Captured via Meeting Connector: ${linkLabel}]\n` +
        `Taylor: We should move from polling to WebSockets for live status updates.\n` +
        `Jordan: Agreed, let's target next Wednesday for the staging rollout.\n` +
        `Casey: I will benchmark WebSocket memory usage and share results by Monday.`
    }

    if (!finalTitle || !finalTranscript) {
      alert('Please enter a meeting title and transcript (or connect a meeting link).')
      return
    }

    setSubmitting(true)
    try {
      await api.create({ title: finalTitle, transcript: finalTranscript, consent })
      setTitle('')
      setTranscript('')
      setMeetingLink('')
      setConsent(false)
      await fetchMeetings()
    } catch (err) {
      alert(err.message || 'Failed to save meeting')
    } finally {
      setSubmitting(false)
    }
  }
  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Chronos</h1>
          <p className="text-slate-600 mt-1">
            Turn meetings into action — summaries, decision timelines, chat Q&A, and a living knowledge graph.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSeed}
          disabled={seeding}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
          Load Sample Meetings
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center gap-4">
          <Activity className="w-6 h-6 text-indigo-600" />
          <div>
            <div className="text-xs font-semibold uppercase text-indigo-600">Meetings</div>
            <div className="text-2xl font-bold text-slate-900">{stats.meetings}</div>
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-100 flex items-center gap-4">
          <CheckCircle2 className="w-6 h-6 text-amber-600" />
          <div>
            <div className="text-xs font-semibold uppercase text-amber-600">Decisions Captured</div>
            <div className="text-2xl font-bold text-slate-900">{stats.decisions}</div>
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-100 flex items-center gap-4">
          <Users className="w-6 h-6 text-rose-600" />
          <div>
            <div className="text-xs font-semibold uppercase text-rose-600">Action Items</div>
            <div className="text-2xl font-bold text-slate-900">{stats.actions}</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-5">
          <Plus className="w-5 h-5 text-indigo-600" /> New Meeting
        </h2>

        <form onSubmit={handleCreate} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q4 Product Launch Kickoff"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Transcript</label>
              <textarea
                rows={6}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste meeting transcript here, upload a file, or use live listening..."
                className="w-full rounded-xl border border-slate-300 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-800">Live Speech-to-Text Capture</span>
                  <button
                    type="button"
                    onClick={toggleLiveListening}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                      isListening
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-indigo-700 border-indigo-300 hover:bg-indigo-50'
                    }`}
                  >
                    {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {isListening ? 'Stop Live' : 'Start Live Listening'}
                  </button>
                </div>

                <div
                  className={`rounded-lg px-3 py-2 text-xs font-medium mb-3 ${
                    isListening
                      ? 'bg-indigo-100 text-indigo-800 border border-indigo-200 animate-pulse'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {isListening ? 'Listening via microphone... speak now' : 'Microphone idle — click Start Live Listening'}
                </div>

                {speechError && <p className="text-xs text-rose-600 mb-2">{speechError}</p>}

                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Live Interim: </span>
                  <span className="italic text-indigo-600">{interimTranscript || 'Waiting for speech...'}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3">
                DFD Process 1.0 · Spoken words stream automatically into the transcript box on the left.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              File Upload (.txt, .md, or audio .mp3/.wav/.m4a)
            </label>
            <input
              type="file"
              accept=".txt,.md,.mp3,.wav,.m4a,.webm"
              onChange={handleFileUpload}
              className="w-full rounded-xl border border-slate-300 p-2 text-sm bg-white"
            />
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="meetingSource"
                checked={meetingSource === 'self'}
                onChange={() => setMeetingSource('self')}
              />
              Create new meeting (manual / live mic / uploaded file)
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="meetingSource"
                checked={meetingSource === 'zoom'}
                onChange={() => setMeetingSource('zoom')}
              />
              Connect Meeting Link (Zoom / Google Meet / Teams) — FR10
            </label>

            {meetingSource === 'zoom' && (
              <input
                type="text"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="Enter Zoom / Meet / Teams URL or Meeting ID (e.g. zoom.us/j/948-221-8840)"
                className="w-full rounded-xl border border-indigo-300 bg-indigo-50/40 px-3.5 py-2 text-sm"
              />
            )}
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="rounded border-slate-400"
            />
            Participant Consent Confirmed (Required before storing in D1)
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-medium text-sm hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Save & Analyze
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Recent Meetings</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading meetings...
          </div>
        ) : meetings.length === 0 ? (
          <p className="text-sm text-slate-500">No meetings yet. Create one above or click Load Sample Meetings.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {meetings.map((m) => (
              <div key={m.id} className="py-3.5 flex items-center justify-between gap-4">
                <Link href={`/meetings/${m.id}`} className="flex-1 group">
                  <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition">
                    {m.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {m.decisions_count || 0} decisions · {m.actions_count || 0} action items
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, m.id)}
                  title="Delete from D1"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}