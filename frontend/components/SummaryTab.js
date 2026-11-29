export default function SummaryTab({ meeting }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold mb-2">Meeting Summary</h2>
        <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
          {meeting.summary || 'No summary available. Click "Regenerate summary".'}
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section>
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Key Decisions
          </h3>
          <ul className="space-y-2">
            {meeting.decisions && meeting.decisions.length > 0 ? (
              meeting.decisions.map((d) => (
                <li key={d.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-0.5 rounded mt-0.5">
                    {d.stage}
                  </span>
                  <p className="text-sm text-slate-700">{d.text}</p>
                </li>
              ))
            ) : (
              <p className="text-sm text-slate-500">No decisions captured.</p>
            )}
          </ul>
        </section>
        <section>
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Action Items
          </h3>
          <ul className="space-y-2">
            {meeting.action_items && meeting.action_items.length > 0 ? (
              meeting.action_items.map((a) => (
                <li key={a.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <input
                    type="checkbox"
                    defaultChecked={a.status === 'completed'}
                    className="mt-0.5 text-indigo-600 shrink-0"
                  />
                  <div>
                    <p className="text-sm text-slate-700">{a.text}</p>
                    <p className="text-xs text-slate-500">
                      {a.owner ? `Owner: ${a.owner}` : ''}
                      {a.owner && a.due_date ? ' · ' : ''}
                      {a.due_date ? `Due: ${a.due_date}` : ''}
                    </p>
                  </div>
                </li>
              ))
            ) : (
              <p className="text-sm text-slate-500">No action items.</p>
            )}
          </ul>
        </section>
      </div>
      {meeting.topics && meeting.topics.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Topics
          </h3>
          <div className="flex flex-wrap gap-2">
            {meeting.topics.map((t) => (
              <span
                key={t.id}
                className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full border border-indigo-100"
              >
                {t.name}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}