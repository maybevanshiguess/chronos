import { useState, useEffect, useRef } from 'react'
import { meetingsApi as api } from '@/lib/api'
import { Send, Loader2 } from 'lucide-react'

export default function ChatTab({ meetingId, meeting }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef(null)

  const ask = async (e) => {
    e.preventDefault()
    if (!input.trim() || sending) return
    const userMsg = input
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }])
    setSending(true)
    try {
      const { answer } = await api.chat(meetingId, userMsg, messages)
      setMessages((prev) => [...prev, { role: 'assistant', text: answer }])
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Error: ' + err.message }])
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex flex-col h-[640px]">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-slate-400 text-sm mt-20">
            Ask anything about this meeting — decisions, owners, dates, or topics.
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={`max-w-[80%] p-3 rounded-2xl ${
                m.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-800'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={ask} className="p-3 border-t border-slate-200 bg-white flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this meeting..."
          className="flex-1 border border-slate-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-indigo-500 outline-none"
          disabled={sending}
        />
        <button
          type="submit"
          disabled={sending}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg font-semibold flex items-center gap-2"
        >
          <Send className="w-4 h-4" /> Send
        </button>
      </form>
    </div>
  )
}