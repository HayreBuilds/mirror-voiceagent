import { useState, useEffect } from 'react'
import axios from 'axios'
import { BarChart2, Phone, Clock } from 'lucide-react'

export default function AnalyticsPage() {
  const [calls, setCalls] = useState<any[]>([])
  const [agents, setAgents] = useState<any[]>([])

  useEffect(() => {
    axios.get('/api/calls').then(r => setCalls(r.data.calls ?? []))
    axios.get('/api/agents').then(r => setAgents(r.data.agents ?? []))
  }, [])

  const agentName = (id: string) => agents.find(a => a.id === id)?.name ?? 'Unknown'

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-white">Call Analytics</h1>
      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center">
          <div className="text-3xl font-bold text-white">{calls.length}</div>
          <div className="text-sm text-gray-400 mt-1">Total Calls</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-teal-400">{calls.filter(c => !c.escalated).length}</div>
          <div className="text-sm text-gray-400 mt-1">Resolved by AI</div>
        </div>
        <div className="card text-center">
          <div className="text-3xl font-bold text-yellow-400">{calls.filter(c => c.escalated).length}</div>
          <div className="text-sm text-gray-400 mt-1">Escalated to Human</div>
        </div>
      </div>
      <div className="card">
        <h3 className="font-semibold text-white mb-4">Recent Calls</h3>
        {calls.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No calls yet. Test your agents in the Test Call tab.</div>
        ) : (
          <div className="space-y-3">
            {calls.map(c => (
              <div key={c.id} className="flex items-center justify-between bg-gray-800 rounded-lg p-3">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-teal-400" />
                  <div>
                    <div className="text-sm text-white">{c.caller_number}</div>
                    <div className="text-xs text-gray-400">{agentName(c.agent_id)} · {new Date(c.created_at).toLocaleDateString()}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 text-xs text-gray-400"><Clock className="w-3 h-3" />{c.duration_seconds}s</div>
                  <span className={`badge ${c.escalated ? 'badge-yellow' : 'badge-green'}`}>{c.escalated ? 'Escalated' : 'Resolved'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
