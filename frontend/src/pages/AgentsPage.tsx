import { useState, useEffect } from 'react'
import axios from 'axios'
import { Bot, Plus, Trash2, Loader, Edit3 } from 'lucide-react'

export default function AgentsPage() {
  const [agents, setAgents] = useState<any[]>([])
  const [creating, setCreating] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', businessType: '', instructions: '', faqContext: '', allowedTopics: '' })

  useEffect(() => { axios.get('/api/agents').then(r => setAgents(r.data.agents ?? [])) }, [])

  const create = async () => {
    setLoading(true)
    try {
      const res = await axios.post('/api/agents', form)
      setAgents([...agents, res.data])
      setCreating(false)
      setForm({ name: '', businessType: '', instructions: '', faqContext: '', allowedTopics: '' })
    } catch (e: any) { alert(e.response?.data?.error ?? e.message) }
    setLoading(false)
  }

  const deleteAgent = async (id: string) => {
    await axios.delete(`/api/agents/${id}`)
    setAgents(agents.filter(a => a.id !== id))
  }

  const TEMPLATES = [
    { name: 'Pizza Palace Bot', businessType: 'pizza restaurant', instructions: 'Take orders, provide menu information, handle complaints graciously.', faqContext: 'Menu: Margherita $12, Pepperoni $14, BBQ Chicken $15. Hours: 11am-11pm. Delivery: 30-45 min.', allowedTopics: 'pizza, orders, delivery, menu, complaints' },
    { name: 'HealthCare Receptionist', businessType: 'medical clinic', instructions: 'Schedule appointments, answer FAQs, collect symptoms. Never provide medical advice.', faqContext: 'Hours: Mon-Fri 8am-6pm. Emergency: call 911. Services: General practice, pediatrics, lab work.', allowedTopics: 'appointments, clinic information, insurance, general health questions' },
    { name: 'Bank Support Agent', businessType: 'retail bank', instructions: 'Help with account questions, transfers, and lost cards. Escalate fraud immediately.', faqContext: 'Hours: 24/7 phone support. Branch hours: Mon-Fri 9am-5pm. Services: checking, savings, loans, credit cards.', allowedTopics: 'accounts, transfers, cards, banking services' },
  ]

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">My Voice Agents</h1>
          <p className="text-gray-400">Build no-code AI phone agents for any business</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setCreating(!creating)}>
          <Plus className="w-4 h-4" />Create Agent
        </button>
      </div>

      {creating && (
        <div className="card space-y-4">
          <h3 className="font-semibold text-white">New Agent</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Agent Name</label><input className="input" placeholder="Pizza Palace Bot" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="label">Business Type</label><input className="input" placeholder="pizza restaurant" value={form.businessType} onChange={e => setForm({ ...form, businessType: e.target.value })} /></div>
          </div>
          <div><label className="label">Instructions</label><textarea className="input resize-none h-20" placeholder="Take orders, answer questions, handle complaints..." value={form.instructions} onChange={e => setForm({ ...form, instructions: e.target.value })} /></div>
          <div><label className="label">FAQ / Knowledge Base</label><textarea className="input resize-none h-24" placeholder="Menu prices, hours, delivery areas, policies..." value={form.faqContext} onChange={e => setForm({ ...form, faqContext: e.target.value })} /></div>
          <div><label className="label">Allowed Topics (comma separated)</label><input className="input" placeholder="orders, menu, delivery, complaints" value={form.allowedTopics} onChange={e => setForm({ ...form, allowedTopics: e.target.value })} /></div>
          <div>
            <div className="label">Quick Templates</div>
            <div className="flex gap-2">
              {TEMPLATES.map(t => <button key={t.name} onClick={() => setForm(t)} className="text-xs text-teal-400 bg-gray-800 hover:bg-gray-700 rounded-full px-3 py-1.5">{t.name}</button>)}
            </div>
          </div>
          <div className="flex gap-3">
            <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={create} disabled={loading || !form.name}>
              {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}Create Agent
            </button>
            <button className="btn-secondary px-6" onClick={() => setCreating(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        {agents.length === 0 && !creating && <div className="col-span-3 card text-center py-12 text-gray-500">No agents yet. Create your first voice agent!</div>}
        {agents.map(a => (
          <div key={a.id} className="card hover:border-teal-600 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 bg-teal-900 rounded-xl flex items-center justify-center"><Bot className="w-6 h-6 text-teal-400" /></div>
              <button onClick={() => deleteAgent(a.id)} className="text-gray-600 hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
            </div>
            <div className="font-semibold text-white">{a.name}</div>
            <div className="text-sm text-gray-400 mt-0.5">{a.business_type}</div>
            {a.allowed_topics && <div className="text-xs text-teal-400 mt-2">Topics: {a.allowed_topics}</div>}
            <div className="text-xs text-gray-600 mt-1">ID: {a.id?.slice(0, 8)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
