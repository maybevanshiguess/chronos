'use client'

import { useEffect, useState } from 'react'
import { meetingsApi as api } from '@/lib/api'
import { Loader2 } from 'lucide-react'

export default function MeetingDetail({ meetingId }) {
  const [meeting, setMeeting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [decisions, setDecisions] = useState([])
  const [actionItems, setActionItems] = useState([])
  const [filterOwner, setFilterOwner] = useState('')
  const [actionStatusFilter, setActionStatusFilter] = useState('all')

  useEffect(() => {
    api.get(meetingId).then(setMeeting)
    loadDetails()
  }, [meetingId])

  const loadDetails = async () => {
    const { decisions: d, action_items: a } = await api.graph(meetingId)
    setDecisions(d)
    setActionItems(a)
  }

  const deleteMeeting = async () => {
    if (!confirm('Are you sure you want to delete this meeting?')) return
    setTimeout(() => window.location.href = '/', 500)
  }

  const reprocessFromD1 = async () => {
    if (!meeting) return
    alert('Reprocessing from D1... Would re-run transcript extraction on: ' + meeting.title)
  }

  const toggleActionStatus = (item) => {
    if (!meeting) return
    const newStatus = item.status === 'pending' ? 'in-progress' : 'completed'
    setActionItems(prev =>
      prev.map(a => a.id === item.id ? { ...item, status: newStatus } : a)
    )
  }

  if (!meeting) {
    return (
      <div className="h-[640px] flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          {meeting.title} — Meeting Detail
        </h1>
        <div className="flex items-center gap-2">
          <button onClick={deleteMeeting} className="px-3 py-1 rounded border border-red-500 text-red-600 text-sm hover:bg-red-500 hover:text-white transition-colors">
            Delete Meeting
          </button>
          <button onClick={reprocessFromD1} className="px-3 py-1 rounded border border-orange-500 text-orange-600 text-sm hover:bg-orange-500 hover:text-white transition-colors">
            Reprocess from D1
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Transcript</h2>
            {meeting.transcript ? (
              <p className="text-slate-600 line-clamp-6">
                {meeting.transcript.substring(0, 500)}{'...'}
              </p>
            ) : (
              <p className="text-slate-500">No transcript available</p>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">Summary</h2>
            {meeting.summary ? (
              <p className="text-slate-600 line-clamp-4">{meeting.summary}</p>
            ) : (
              <p className="text-slate-500">No summary yet</p>
            )}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium text-slate-700 mb-2">Consent</p>
          <p className={`${meeting.consent === 1 ? 'text-green-600' : 'text-red-600'}`}>
            {meeting.consent === 1 ? 'Confirmed' : 'Not confirmed'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Participants: {meeting.participants ? meeting.participants.join(', ') : 'Unknown'}
          </p>
        </div>
      </div>

      {/* Decisions Section */}
      <div className="mt-8 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Decisions</h2>
        {decisions.length === 0 ? (
          <p className="text-slate-500">No decisions yet</p>
        ) : (
          <div className="space-y-3">
            {decisions.map((d) => (
              <div key={d.id} className="p-3 rounded-lg border-l-4 border-indigo-500 bg-slate-50">
                <p className="font-medium text-slate-900">{d.text}</p>
                <p className="text-xs text-slate-500">
                  Stage: {d.stage} · Created: {new Date(d.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-slate-500">
          Filter: <span onClick={() => setFilterOwner('')} className="cursor-pointer text-indigo-600">
            All
          </span>
        </p>
      </div>

      {/* Action Items Section with Status Filtering */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-slate-900">
          Action Items ({actionItems.length})
        </h2>

        {/* Status filter */}
        <div className="mb-3 flex gap-2">
          <button
            onClick={() => setActionStatusFilter('all')}
            className="px-3 py-1 rounded border border-indigo-500 text-indigo-600 text-sm hover:bg-indigo-100 transition-colors {actionStatusFilter === 'all' ? 'bg-indigo-100' : ''}"
          >
            All
          </button>
          <button
            onClick={() => setActionStatusFilter('pending')}
            className="px-3 py-1 rounded border border-slate-300 text-slate-600 text-sm hover:bg-slate-100 transition-colors {actionStatusFilter === 'pending' ? 'bg-slate-100' : ''}"
          >
            Pending
          </button>
          <button
            onClick={() => setActionStatusFilter('in-progress')}
            className="px-3 py-1 rounded border border-slate-300 text-slate-600 text-sm hover:bg-slate-100 transition-colors {actionStatusFilter === 'in-progress' ? 'bg-slate-100' : ''}"
          >
            In Progress
          </button>
          <button
            onClick={() => setActionStatusFilter('completed')}
            className="px-3 py-1 rounded border border-slate-300 text-slate-600 text-sm hover:bg-slate-100 transition-colors {actionStatusFilter === 'completed' ? 'bg-slate-100' : ''}"
          >
            Completed
          </button>
        </div>

        {/* Owner filter */}
        <div className="mb-3 flex gap-2">
          <button
            onClick={() => setFilterOwner('')}
            className="px-3 py-1 rounded border border-indigo-500 text-indigo-600 text-sm hover:bg-indigo-100 transition-colors {filterOwner === '' ? 'bg-indigo-100' : ''}"
          >
            All Owners
          </button>
        </div>

        {actionItems.length === 0 ? (
          <p className="text-slate-500 py-4">No action items</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {actionItems.map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-lg border-b flex items-center gap-3 {a.status === 'completed' ? 'bg-green-50 border-green-200' : a.status === 'in-progress' ? 'bg-amber-50 border-amber-200' : 'bg-white'}"
              >
                <div className="w-2 h-2 rounded-full {
                  a.status === 'completed' ? 'bg-green-500' : a.status === 'in-progress' ? 'bg-amber-500' : 'bg-slate-400'
                }"></div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate max-w-xs">
                    {a.text}
                  </p>
                  <p className="text-xs text-slate-500">
                    Owner: {a.owner || 'Unassigned'} · Status: {a.status}
                  </p>
                </div>
                <button
                  onClick={() => toggleActionStatus(a)}
                  className="text-indigo-600 text-sm hover:underline"
                >
                  Toggle Status
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}