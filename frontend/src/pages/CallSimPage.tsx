import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { Phone, PhoneOff, Send, Bot, User, Loader } from 'lucide-react'

export default function CallSimPage() {
  const [agents, setAgents] = useState<any[]>([])
  const [selectedAgent, setSelectedAgent] = useState('')
  const [callId, setCallId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Array<{ role: string; text: string }>>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { axios.get('/api/agents').then(r => setAgents(r.data.agents ?? [])) }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const startCall = async () => {
    if (!selectedAgent) return
    setLoading(true)
    try {
      const res = await axios.post('/api/calls/start', { agentId: selectedAgent, callerNumber: '+1-555-DEMO' })
      setCallId(res.data.callId)
      setMessages([{ role: 'agent', text: res.data.greeting }])
    } catch (e: any) { alert(e.response?.data?.error ?? e.message) }
    setLoading(false)
  }

  const sendMessage = async () => {
    if (!input.trim() || !callId || !selectedAgent) return
    const text = input; setInput(''); setLoading(true)
    setMessages(m => [...m, { role: 'caller', text }])
    try {
      const res = await axios.post(`/api/calls/${callId}/message`, { message: text, agentId: selectedAgent })
      setMessages(m => [...m, { role: 'agent', text: res.data.response }])
      if (res.data.needsEscalation) {
        setMessages(m => [...m, { role: 'system', text: '⚠️ Agent is requesting transfer to human representative' }])
      }
    } catch (e: any) { alert(e.response?.data?.error ?? e.message) }
    setLoading(false)
  }

  const endCall = async () => {
    if (!callId) return
    await axios.post(`/api/calls/${callId}/end`)
    setCallId(null)
    setMessages(m => [...m, { role: 'system', text: '📞 Call ended' }])
  }

  const agent = agents.find(a => a.id === selectedAgent)

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white mb-1">Test Call Simulator</h1>
        <p className="text-gray-400">Simulate real phone calls with your AI agent — Nemotron + NemoGuard</p>
      </div>

      {!callId ? (
        <div className="card space-y-4">
          <label className="label">Select Agent</label>
          <select className="input" value={selectedAgent} onChange={e => setSelectedAgent(e.target.value)}>
            <option value="">-- Choose an agent --</option>
            {agents.map(a => <option key={a.id} value={a.id}>{a.name} ({a.business_type})</option>)}
          </select>
          {agent && (
            <div className="bg-gray-800 rounded-lg p-4">
              <div className="text-sm font-medium text-white mb-1">{agent.name}</div>
              <div className="text-xs text-gray-400">{agent.business_type}</div>
              <div className="text-xs text-teal-400 mt-1">Topics: {agent.allowed_topics}</div>
            </div>
          )}
          <button className="btn-primary w-full py-3 flex items-center justify-center gap-2" onClick={startCall} disabled={loading || !selectedAgent}>
            {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Phone className="w-5 h-5" />}
            Start Call
          </button>
        </div>
      ) : (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-400 font-medium">Call Active</span>
              <span className="text-gray-400 text-sm">— {agent?.name}</span>
            </div>
            <button className="flex items-center gap-2 text-red-400 hover:text-red-300 border border-red-800 hover:border-red-600 rounded-lg px-3 py-1.5 text-sm transition-colors" onClick={endCall}>
              <PhoneOff className="w-4 h-4" />End Call
            </button>
          </div>

          <div className="space-y-3 max-h-80 overflow-auto mb-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === 'caller' ? 'flex-row-reverse' : ''}`}>
                {m.role !== 'system' && (
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === 'agent' ? 'bg-teal-900' : 'bg-blue-900'}`}>
                    {m.role === 'agent' ? <Bot className="w-4 h-4 text-teal-400" /> : <User className="w-4 h-4 text-blue-400" />}
                  </div>
                )}
                <div className={`max-w-xs rounded-xl px-4 py-2.5 text-sm ${
                  m.role === 'system' ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-800 text-xs w-full text-center' :
                  m.role === 'agent' ? 'bg-gray-800 text-gray-200' : 'bg-blue-900 text-white'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3"><div className="w-8 h-8 rounded-full bg-teal-900 flex items-center justify-center"><Bot className="w-4 h-4 text-teal-400" /></div><div className="bg-gray-800 rounded-xl px-4 py-2.5"><Loader className="w-4 h-4 text-teal-400 animate-spin" /></div></div>
            )}
            <div ref={endRef} />
          </div>

          <div className="flex gap-3 border-t border-gray-800 pt-4">
            <input className="input flex-1" placeholder="Say something to the agent..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} />
            <button className="btn-primary px-4 flex items-center gap-2" onClick={sendMessage} disabled={loading || !input.trim()}>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Safety Layers Active on Every Message</h3>
        <div className="grid grid-cols-2 gap-2">
          {['Jailbreak Detection (NemoJail)', 'Topic Guard (NemoGuard)', 'Nemotron-3-Nano Response', 'Context Window (20 turns)'].map(s => (
            <div key={s} className="flex items-center gap-2 text-xs text-gray-300"><div className="w-1.5 h-1.5 rounded-full bg-teal-400" />{s}</div>
          ))}
        </div>
      </div>
    </div>
  )
}
