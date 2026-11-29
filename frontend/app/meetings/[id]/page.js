'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Loader2, MessageCircle, Share2, Activity, Clock, FolderTree } from 'lucide-react'
import { meetingsApi as api } from '@/lib/api'
import SummaryTab from '@/components/SummaryTab'
import TimelineTab from '@/components/TimelineTab'
import ChatTab from '@/components/ChatTab'
import KnowledgeGraph from '@/components/KnowledgeGraph'

export default function MeetingPage() {
  const { id } = useParams()
  const router = useRouter()
  const [meeting, setMeeting] = useState(null)
  const [tab, setTab] = useState('summary')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get(id)
      .then(setMeeting)
      .catch(() => alert('Failed to load meeting'))
      .finally(() => setLoading(false))
  }, [id])

  const tabs = [
    { key: 'summary', label: 'Summary', icon: <Activity className="w-4 h-4" /> },
    { key: 'timeline', label: 'Decision Timeline', icon: <Clock className="w-4 h-4" /> },
    { key: 'chat', label: 'Chat Q&A', icon: <MessageCircle className="w-4 h-4" /> },
    { key: 'graph', label: 'Knowledge Graph', icon: <FolderTree className="w-4 h-4" /> },
  ]

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
      </div>
    )
  }
  if (!meeting) {
    return <div className="p-10 text-center">Meeting not found.</div>
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <nav className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-slate-400 hover:text-slate-600">
            ← Back
          </button>
          <h1 className="text-2xl font-bold">{meeting.title}</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() =>
              api.summary(id).then(({ summary }) =>
                setMeeting((prev) => (prev ? { ...prev, summary } : null))
              )
            }
            className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-md hover:bg-indigo-200"
          >
            Regenerate summary
          </button>
        </div>
      </nav>

      <div className="flex gap-4">
        <div className="w-full md:w-72 flex-none shrink-0">
          <div className="flex flex-col gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition ${
                  tab === t.key
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>
          <div className="mt-8 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Meeting info</h3>
            <p className="text-sm text-slate-600">
              <span className="font-semibold">Created:</span>{' '}
              {new Date(meeting.created_at).toLocaleString()}
            </p>
            <p className="text-sm text-slate-600">
              <span className="font-semibold">Participants:</span>{' '}
              {meeting.participants?.join(', ') || '—'}
            </p>
          </div>
        </div>
        <div className="flex-1">
          {tab === 'summary' && <SummaryTab meeting={meeting} />}
          {tab === 'timeline' && <TimelineTab meetingId={id} />}
          {tab === 'chat' && <ChatTab meetingId={id} meeting={meeting} />}
          {tab === 'graph' && <KnowledgeGraph meetingId={id} />}
        </div>
      </div>
    </div>
  )
}