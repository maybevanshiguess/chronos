import { useEffect, useState } from 'react'
import { meetingsApi as api } from '@/lib/api'
import { ArrowRight, Clock, Loader2 } from 'lucide-react'

const STAGE_COLOR = {
  proposed: 'border-amber-200 bg-amber-50 text-amber-700',
  agreed: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  rejected: 'border-rose-200 bg-rose-50 text-rose-700',
  implemented: 'border-emerald-200 bg-emerald-50 text-emerald-700',
}

export default function TimelineTab({ meetingId }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .timeline(meetingId)
      .then(setData)
      .finally(() => setLoading(false))
  }, [meetingId])

  if (loading) {
    return (
      <div className="h-[600px] flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold">Decision Evolution Timeline</h2>
        <p className="text-sm text-slate-500">
          How each decision changed over time — who moved it from proposed to agreed, rejected, or implemented.
        </p>
      </div>
      {!data || data.decisions.length === 0 ? (
        <div className="text-center py-10 text-slate-500">No decisions captured yet.</div>
      ) : (
        <div className="space-y-5">
          {data.decisions.map((d) => {
            const evo = d.evolution || []
            const last = evo[evo.length - 1] || { stage: d.stage, text: d.text, actor: '—', timestamp: d.created_at }
            return (
              <div key={d.id} className="border border-slate-200 rounded-xl p-5 mb-2">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{d.text}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Current stage: <span className="font-semibold capitalize">{d.stage}</span>
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full border capitalize ${STAGE_COLOR[d.stage] || ''}`}>
                    {d.stage}
                  </span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-3">
                  {evo.map((e, i) => (
                    <div key={e.id} className="flex flex-col items-center w-20 shrink-0">
                      <div className={`text-xs font-bold px-2 py-1 rounded border capitalize ${STAGE_COLOR[e.stage] || STAGE_COLOR.proposed}`}>
                        {e.stage}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1.5 truncate" title={e.actor || ''}>
                        {e.actor || '—'}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate" title={e.timestamp || ''}>
                        {e.timestamp ? new Date(e.timestamp).toLocaleDateString() : '—'}
                      </div>
                      {i < evo.length - 1 && (
                        <ArrowRight className="w-3 h-3 text-slate-300 mt-2 self-center shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-3">
                  <span className="text-sm font-semibold text-slate-700">Outcome ({last.actor || '—'}):</span>{' '}
                  <p className="text-sm text-slate-600">{last.text}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}