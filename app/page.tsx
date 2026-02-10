'use client'

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import {
  getSchedule,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  triggerScheduleNow,
  cronToHuman,
  type Schedule,
  type ExecutionLog,
} from '@/lib/scheduler'
import {
  Loader2,
  X,
  RefreshCw,
  Check,
  Send,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Info,
  Copy,
  Plus,
  Search,
  Settings,
  Clock,
  TrendingUp,
  Activity,
  Mail,
  Play,
  Pause,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AGENT_ID = '698ba17d1cd6c3fc32ba1633'
const SCHEDULE_ID = '698ba188ebe6fd87d1dcc0dd'

const STORAGE_KEYS = {
  SETTINGS: 'stock_portfolio_settings',
  HISTORY: 'stock_portfolio_history',
}

const DEFAULT_TICKERS = ['AAPL', 'GOOGL', 'MSFT']
const DEFAULT_EMAIL = ''
const DEFAULT_HOUR = '07'
const DEFAULT_MINUTE = '00'
const DEFAULT_TIMEZONE = 'America/New_York'

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
]

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

const THEME_VARS = {
  '--background': '220 25% 7%',
  '--foreground': '220 15% 85%',
  '--card': '220 22% 10%',
  '--card-foreground': '220 15% 85%',
  '--popover': '220 20% 13%',
  '--popover-foreground': '220 15% 85%',
  '--primary': '220 80% 55%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '220 18% 16%',
  '--secondary-foreground': '220 15% 80%',
  '--accent': '160 70% 45%',
  '--accent-foreground': '0 0% 100%',
  '--destructive': '0 75% 55%',
  '--destructive-foreground': '0 0% 100%',
  '--muted': '220 15% 20%',
  '--muted-foreground': '220 12% 55%',
  '--border': '220 18% 18%',
  '--input': '220 15% 24%',
  '--ring': '220 80% 55%',
  '--radius': '0.125rem',
} as React.CSSProperties

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AppSettings {
  tickers: string[]
  email: string
  scheduleHour: string
  scheduleMinute: string
  timezone: string
}

interface AnalysisEntry {
  id: string
  timestamp: string
  content: string
  tickers: string[]
  metadata?: {
    agent_name?: string
    model?: string
    provider?: string
  }
}

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------

const SAMPLE_ANALYSIS = `# Daily Stock Analysis - February 10, 2026

## Portfolio Overview
**Total Holdings Summary:**
- **AAPL** (Apple Inc.)
- **GOOGL** (Alphabet Inc.)
- **MSFT** (Microsoft Corporation)

## Individual Stock Analysis

### AAPL (Apple Inc.)
- **Current Price:** $245.12
- **Daily Change:** +1.35%
- **52-Week Range:** $198.50 - $260.10
- **Market Cap:** $3.8T

**Recent News:**
- Apple announces new AI features for iPhone 17 lineup.
- Q1 2026 earnings beat expectations with $124.3B revenue.

**Analyst Ratings:**
- Average rating: Buy (4.2/5)
- Price target: $275.00

**Outlook:**
- Short-term outlook remains positive due to strong product cycle and AI integration momentum.

---

### GOOGL (Alphabet Inc.)
- **Current Price:** $192.45
- **Daily Change:** -0.42%
- **52-Week Range:** $155.20 - $210.80
- **Market Cap:** $2.4T

**Recent News:**
- Google Cloud revenue surpasses $50B annual run rate.
- Regulatory hearing scheduled for March 2026.

**Analyst Ratings:**
- Average rating: Buy (4.0/5)
- Price target: $215.00

**Outlook:**
- The outlook is currently stable driven by AI developments and cloud growth, though regulatory headwinds present moderate risk.

---

### MSFT (Microsoft Corporation)
- **Current Price:** $458.30
- **Daily Change:** +0.89%
- **52-Week Range:** $380.00 - $475.50
- **Market Cap:** $3.4T

**Recent News:**
- Azure revenue growth accelerates to 38% YoY.
- Copilot adoption reaches 100M paid users.

**Analyst Ratings:**
- Average rating: Strong Buy (4.5/5)
- Price target: $500.00

**Outlook:**
- Analysts express a positive outlook for Microsoft, influenced by Azure cloud growth and expanding AI Copilot revenue.

---

## Market Context
- The overall market is modestly up, with the S&P 500 gaining 0.3%. Tech sector continues to benefit from AI spending tailwinds, though elevated interest rates present ongoing headwinds.

## Key Alerts
- **AAPL:** Significant price movement of +1.35% detected.
- **GOOGL:** Regulatory hearing date announced for March 2026.
- **MSFT:** Upgraded by Goldman Sachs to Conviction Buy.

## Actionable Insights
- Consider holding all three positions given strong fundamentals and positive momentum.
- Watch for GOOGL regulatory developments that could impact share price.
- MSFT represents the strongest buy opportunity with Azure acceleration.

---

*Data sources: Yahoo Finance, Google Finance, MarketWatch, as of 2026-02-10T07:15:00Z. Confidence level: High.*`

const SAMPLE_HISTORY: AnalysisEntry[] = [
  {
    id: 'sample-1',
    timestamp: '2026-02-10T07:00:00Z',
    content: SAMPLE_ANALYSIS,
    tickers: ['AAPL', 'GOOGL', 'MSFT'],
    metadata: { agent_name: 'Stock Analysis Agent', model: 'perplexity/sonar-reasoning-pro', provider: 'perplexity' },
  },
  {
    id: 'sample-2',
    timestamp: '2026-02-09T07:00:00Z',
    content: '# Daily Stock Analysis - February 9, 2026\n\n## Portfolio Overview\n**Total Holdings Summary:**\n- **AAPL** (Apple Inc.)\n- **GOOGL** (Alphabet Inc.)\n- **MSFT** (Microsoft Corporation)\n\n## Individual Stock Analysis\n\n### AAPL (Apple Inc.)\n- **Current Price:** $241.88\n- **Daily Change:** -0.52%\n\n**Outlook:**\n- Neutral on light volume ahead of earnings guidance.\n\n---\n\n### GOOGL (Alphabet Inc.)\n- **Current Price:** $193.26\n- **Daily Change:** +0.18%\n\n**Outlook:**\n- Steady with minor positive sentiment.\n\n---\n\n### MSFT (Microsoft Corporation)\n- **Current Price:** $454.25\n- **Daily Change:** +1.12%\n\n**Outlook:**\n- Positive after Azure growth numbers released.\n\n## Actionable Insights\n- Monitor AAPL for re-entry below $240. MSFT continues upward trend.',
    tickers: ['AAPL', 'GOOGL', 'MSFT'],
    metadata: { agent_name: 'Stock Analysis Agent', model: 'perplexity/sonar-reasoning-pro', provider: 'perplexity' },
  },
  {
    id: 'sample-3',
    timestamp: '2026-02-08T07:00:00Z',
    content: '# Daily Stock Analysis - February 8, 2026\n\n## Portfolio Overview\n- **AAPL** - $243.14 (+0.85%)\n- **GOOGL** - $192.91 (-0.33%)\n- **MSFT** - $449.20 (+0.45%)\n\n## Key Alerts\n- **MSFT:** Q2 earnings report next week.\n- **AAPL:** Supply chain improvements noted.\n\n## Actionable Insights\n- All positions remain hold-rated. Watch MSFT earnings closely.',
    tickers: ['AAPL', 'GOOGL', 'MSFT'],
    metadata: { agent_name: 'Stock Analysis Agent', model: 'perplexity/sonar-reasoning-pro', provider: 'perplexity' },
  },
]

// ---------------------------------------------------------------------------
// Markdown renderer
// ---------------------------------------------------------------------------

function formatInline(text: string) {
  const boldParts = text.split(/\*\*(.*?)\*\*/g)
  if (boldParts.length === 1) {
    const italicParts = text.split(/\*(.*?)\*/g)
    if (italicParts.length === 1) return text
    return italicParts.map((part, i) =>
      i % 2 === 1 ? <em key={i} className="italic text-muted-foreground">{part}</em> : part
    )
  }
  return boldParts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-4 mb-1 tracking-tight text-foreground">{formatInline(line.slice(4))}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-4 mb-1.5 tracking-tight text-foreground">{formatInline(line.slice(3))}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-5 mb-2 tracking-tight text-foreground">{formatInline(line.slice(2))}</h2>
        if (line.trim() === '---')
          return <Separator key={i} className="my-3" />
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm leading-relaxed">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return { tickers: DEFAULT_TICKERS, email: DEFAULT_EMAIL, scheduleHour: DEFAULT_HOUR, scheduleMinute: DEFAULT_MINUTE, timezone: DEFAULT_TIMEZONE }
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        tickers: Array.isArray(parsed?.tickers) ? parsed.tickers : DEFAULT_TICKERS,
        email: parsed?.email ?? DEFAULT_EMAIL,
        scheduleHour: parsed?.scheduleHour ?? DEFAULT_HOUR,
        scheduleMinute: parsed?.scheduleMinute ?? DEFAULT_MINUTE,
        timezone: parsed?.timezone ?? DEFAULT_TIMEZONE,
      }
    }
  } catch { /* ignore */ }
  return { tickers: DEFAULT_TICKERS, email: DEFAULT_EMAIL, scheduleHour: DEFAULT_HOUR, scheduleMinute: DEFAULT_MINUTE, timezone: DEFAULT_TIMEZONE }
}

function saveSettings(s: AppSettings) {
  try { localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s)) } catch { /* ignore */ }
}

function loadHistory(): AnalysisEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    }
  } catch { /* ignore */ }
  return []
}

function saveHistory(h: AnalysisEntry[]) {
  try { localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(h)) } catch { /* ignore */ }
}

function extractAnalysisContent(apiResult: any): string {
  if (!apiResult) return ''
  // The AIAgentResponse has: { success, response: { status, result, message, metadata }, raw_response }
  const resp = apiResult?.response
  // raw_response at the top level often has the full text
  if (typeof apiResult?.raw_response === 'string' && apiResult.raw_response.length > 0) return apiResult.raw_response
  // response.message may contain the agent text
  if (typeof resp?.message === 'string' && resp.message.length > 0) return resp.message
  // response.result could be string or object
  if (typeof resp?.result === 'string' && resp.result.length > 0) return resp.result
  if (typeof resp?.result?.content === 'string') return resp.result.content
  if (typeof resp?.result?.text === 'string') return resp.result.text
  if (typeof resp?.result?.answer === 'string') return resp.result.answer
  if (typeof resp === 'string' && resp.length > 0) return resp
  // Fallback: stringify whatever we have
  return JSON.stringify(resp?.result ?? resp ?? apiResult, null, 2)
}

function extractMetadata(apiResult: any) {
  const m = apiResult?.response?.metadata
  return {
    agent_name: m?.agent_name ?? 'Stock Analysis Agent',
    model: m?.model ?? 'perplexity/sonar-reasoning-pro',
    provider: m?.provider ?? 'perplexity',
    timestamp: m?.timestamp ?? '',
  }
}

function formatDate(iso: string): string {
  if (!iso) return 'N/A'
  try {
    const d = new Date(iso)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch { return iso }
}

function formatDateTime(iso: string): string {
  if (!iso) return 'N/A'
  try {
    const d = new Date(iso)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
  } catch { return iso }
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// ---------------------------------------------------------------------------
// Settings Modal Component
// ---------------------------------------------------------------------------

function SettingsModal({ settings, onSave, onClose }: { settings: AppSettings; onSave: (s: AppSettings) => void; onClose: () => void }) {
  const [local, setLocal] = useState<AppSettings>({ ...settings })
  const [tickerInput, setTickerInput] = useState('')
  const [saved, setSaved] = useState(false)

  function addTicker() {
    const t = tickerInput.trim().toUpperCase()
    if (t && !local.tickers.includes(t)) {
      setLocal(prev => ({ ...prev, tickers: [...prev.tickers, t] }))
    }
    setTickerInput('')
  }

  function removeTicker(ticker: string) {
    setLocal(prev => ({ ...prev, tickers: prev.tickers.filter(t => t !== ticker) }))
  }

  function handleSave() {
    onSave(local)
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
  const minutes = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <Card className="w-full max-w-lg mx-4 bg-card border-border shadow-2xl" onClick={e => e.stopPropagation()}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold tracking-tight">Settings</CardTitle>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7"><X className="h-4 w-4" /></Button>
          </div>
          <CardDescription className="text-xs text-muted-foreground">Configure your portfolio tickers, email, and schedule.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Tickers */}
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Stock Tickers</Label>
            <div className="flex gap-2">
              <Input
                value={tickerInput}
                onChange={e => setTickerInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTicker() } }}
                placeholder="Enter ticker symbol"
                className="bg-input border-border text-sm h-8"
              />
              <Button variant="secondary" size="sm" onClick={addTicker} className="h-8 px-3">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {local.tickers.map(t => (
                <Badge key={t} variant="secondary" className="text-xs font-mono px-2 py-0.5 cursor-pointer hover:bg-destructive/20 transition-colors" onClick={() => removeTicker(t)}>
                  {t} <X className="h-3 w-3 ml-1" />
                </Badge>
              ))}
              {local.tickers.length === 0 && <span className="text-xs text-muted-foreground">No tickers configured</span>}
            </div>
          </div>

          <Separator />

          {/* Email */}
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Email Address</Label>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <Input
                type="email"
                value={local.email}
                onChange={e => setLocal(prev => ({ ...prev, email: e.target.value }))}
                placeholder="your@email.com"
                className="bg-input border-border text-sm h-8"
              />
            </div>
          </div>

          <Separator />

          {/* Schedule Time */}
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Schedule Time</Label>
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <Select value={local.scheduleHour} onValueChange={v => setLocal(prev => ({ ...prev, scheduleHour: v }))}>
                <SelectTrigger className="w-20 h-8 bg-input border-border text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{hours.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
              </Select>
              <span className="text-muted-foreground font-mono">:</span>
              <Select value={local.scheduleMinute} onValueChange={v => setLocal(prev => ({ ...prev, scheduleMinute: v }))}>
                <SelectTrigger className="w-20 h-8 bg-input border-border text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>{minutes.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          {/* Timezone */}
          <div className="space-y-2">
            <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Timezone</Label>
            <Select value={local.timezone} onValueChange={v => setLocal(prev => ({ ...prev, timezone: v }))}>
              <SelectTrigger className="bg-input border-border text-sm h-8"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIMEZONES.map(tz => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
        <CardFooter className="pt-2 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={handleSave} className="bg-primary text-primary-foreground">
            {saved ? <><Check className="h-3.5 w-3.5 mr-1" /> Saved</> : 'Save Settings'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// AnalysisCard Component
// ---------------------------------------------------------------------------

function AnalysisCard({ entry, defaultExpanded = false }: { entry: AnalysisEntry; defaultExpanded?: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [copied, setCopied] = useState(false)

  const headline = entry.content.split('\n').find(l => l.startsWith('# '))?.slice(2) ?? 'Stock Analysis'
  const dateStr = formatDateTime(entry.timestamp)

  async function handleCopy() {
    await copyToClipboard(entry.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-sm font-medium tracking-tight truncate">{headline}</CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
              <Calendar className="h-3 w-3" /> {dateStr}
              {Array.isArray(entry.tickers) && entry.tickers.length > 0 && (
                <span className="flex gap-1 ml-1">
                  {entry.tickers.map(t => (
                    <Badge key={t} variant="outline" className="text-[10px] font-mono px-1 py-0">{t}</Badge>
                  ))}
                </span>
              )}
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => { e.stopPropagation(); handleCopy() }}>
              {copied ? <Check className="h-3 w-3 text-accent" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
            </Button>
            {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
          </div>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="pt-0">
          <Separator className="mb-3" />
          <ScrollArea className="max-h-[500px]">
            {renderMarkdown(entry.content)}
          </ScrollArea>
          {entry.metadata && (
            <div className="mt-3 pt-2 border-t border-border flex items-center gap-2 text-[10px] text-muted-foreground">
              <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0">{entry.metadata.model ?? 'N/A'}</Badge>
              <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0">{entry.metadata.provider ?? 'N/A'}</Badge>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Schedule Panel Component
// ---------------------------------------------------------------------------

function SchedulePanel() {
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionMsg, setActionMsg] = useState('')
  const [showLogs, setShowLogs] = useState(false)

  const fetchScheduleData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await getSchedule(SCHEDULE_ID)
      if (res.success && res.schedule) setSchedule(res.schedule)
      else setError(res.error ?? 'Failed to load schedule')
      const logsRes = await getScheduleLogs(SCHEDULE_ID, { limit: 10 })
      if (logsRes.success) setLogs(logsRes.executions)
    } catch (e) {
      setError('Failed to fetch schedule data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchScheduleData() }, [fetchScheduleData])

  async function handleToggle() {
    if (!schedule) return
    setActionMsg('')
    const result = schedule.is_active
      ? await pauseSchedule(SCHEDULE_ID)
      : await resumeSchedule(SCHEDULE_ID)
    if (result.success) {
      setActionMsg(schedule.is_active ? 'Schedule paused' : 'Schedule resumed')
      fetchScheduleData()
    } else {
      setActionMsg(result.error ?? 'Action failed')
    }
    setTimeout(() => setActionMsg(''), 3000)
  }

  async function handleTrigger() {
    setActionMsg('')
    const result = await triggerScheduleNow(SCHEDULE_ID)
    if (result.success) {
      setActionMsg('Schedule triggered -- running now')
      setTimeout(() => fetchScheduleData(), 3000)
    } else {
      setActionMsg(result.error ?? 'Trigger failed')
    }
    setTimeout(() => setActionMsg(''), 4000)
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium tracking-tight flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" /> Schedule Management
          </CardTitle>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={fetchScheduleData} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {error}</p>}
        {actionMsg && <p className="text-xs text-accent flex items-center gap-1"><Check className="h-3 w-3" /> {actionMsg}</p>}

        {schedule ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Status</span>
                <div className="flex items-center gap-1.5">
                  <div className={`h-2 w-2 rounded-full ${schedule.is_active ? 'bg-[hsl(160,70%,45%)]' : 'bg-[hsl(0,75%,55%)]'}`} />
                  <span className="text-xs font-medium">{schedule.is_active ? 'Active' : 'Paused'}</span>
                </div>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Schedule</span>
                <p className="text-xs font-mono">{schedule.cron_expression ? cronToHuman(schedule.cron_expression) : 'N/A'}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Next Run</span>
                <p className="text-xs">{schedule.next_run_time ? formatDateTime(schedule.next_run_time) : 'N/A'}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Timezone</span>
                <p className="text-xs font-mono">{schedule.timezone ?? 'N/A'}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Last Run</span>
                <p className="text-xs">{schedule.last_run_at ? formatDateTime(schedule.last_run_at) : 'Never'}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Last Result</span>
                <p className="text-xs">
                  {schedule.last_run_success === null ? 'N/A' : schedule.last_run_success ? (
                    <span className="text-[hsl(160,70%,45%)]">Success</span>
                  ) : (
                    <span className="text-destructive">Failed</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={handleToggle}>
                {schedule.is_active ? <><Pause className="h-3 w-3 mr-1" /> Pause</> : <><Play className="h-3 w-3 mr-1" /> Resume</>}
              </Button>
              <Button variant="secondary" size="sm" className="h-7 text-xs" onClick={handleTrigger}>
                <RefreshCw className="h-3 w-3 mr-1" /> Run Now
              </Button>
            </div>

            {/* Execution Logs */}
            <div className="pt-1">
              <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors" onClick={() => setShowLogs(!showLogs)}>
                {showLogs ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                Execution History ({logs.length})
              </button>
              {showLogs && (
                <ScrollArea className="max-h-48 mt-2">
                  <div className="space-y-1.5">
                    {logs.length === 0 && <p className="text-xs text-muted-foreground">No execution logs yet</p>}
                    {logs.map(log => (
                      <div key={log.id} className="flex items-center justify-between px-2 py-1.5 rounded bg-secondary/50 text-xs">
                        <div className="flex items-center gap-2">
                          <div className={`h-1.5 w-1.5 rounded-full ${log.success ? 'bg-[hsl(160,70%,45%)]' : 'bg-destructive'}`} />
                          <span className="font-mono text-muted-foreground">{formatDateTime(log.executed_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Attempt {log.attempt}/{log.max_attempts}</span>
                          {log.success ? (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 text-[hsl(160,70%,45%)] border-[hsl(160,70%,45%)]/30">OK</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 text-destructive border-destructive/30">FAIL</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </>
        ) : loading ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground py-4 justify-center">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading schedule...
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Home() {
  // State
  const [settings, setSettings] = useState<AppSettings>({ tickers: DEFAULT_TICKERS, email: DEFAULT_EMAIL, scheduleHour: DEFAULT_HOUR, scheduleMinute: DEFAULT_MINUTE, timezone: DEFAULT_TIMEZONE })
  const [history, setHistory] = useState<AnalysisEntry[]>([])
  const [latestAnalysis, setLatestAnalysis] = useState<AnalysisEntry | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedLatest, setExpandedLatest] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Load persisted state on mount
  useEffect(() => {
    setMounted(true)
    const s = loadSettings()
    setSettings(s)
    const h = loadHistory()
    setHistory(h)
    if (h.length > 0) {
      setLatestAnalysis(h[0])
    }
  }, [])

  // Save settings
  function handleSaveSettings(s: AppSettings) {
    setSettings(s)
    saveSettings(s)
  }

  // Run analysis
  async function runAnalysis() {
    if (settings.tickers.length === 0) {
      setError('Add at least one stock ticker in Settings before running analysis.')
      return
    }
    setIsLoading(true)
    setError('')
    setStatusMsg('Running stock analysis...')

    const tickersList = settings.tickers.join(', ')
    let message = `Analyze the following stocks and provide a comprehensive briefing: ${tickersList}. Include current prices, daily changes, recent news, and market outlook for each stock.`
    if (settings.email) {
      message += ` Send the analysis report to ${settings.email}.`
    }

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        const content = extractAnalysisContent(result)
        const meta = extractMetadata(result)
        const entry: AnalysisEntry = {
          id: generateId(),
          timestamp: new Date().toISOString(),
          content,
          tickers: [...settings.tickers],
          metadata: { agent_name: meta.agent_name, model: meta.model, provider: meta.provider },
        }
        setLatestAnalysis(entry)
        const newHistory = [entry, ...history]
        setHistory(newHistory)
        saveHistory(newHistory)
        setStatusMsg('Analysis complete')
        setExpandedLatest(true)
      } else {
        setError(result.error ?? 'Analysis failed. Please try again.')
      }
    } catch (e) {
      setError('Network error. Could not reach analysis agent.')
    } finally {
      setIsLoading(false)
      setTimeout(() => setStatusMsg(''), 3000)
    }
  }

  // Determine display data
  const displayHistory = showSample ? SAMPLE_HISTORY : history
  const displayLatest = showSample ? { ...SAMPLE_HISTORY[0] } : latestAnalysis
  const displayTickers = showSample ? DEFAULT_TICKERS : settings.tickers

  // Filter history
  const filteredHistory = searchQuery
    ? displayHistory.filter(e => e.content.toLowerCase().includes(searchQuery.toLowerCase()) || (Array.isArray(e.tickers) && e.tickers.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))))
    : displayHistory

  if (!mounted) {
    return (
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-primary" />
            <h1 className="text-sm font-semibold tracking-tight">Stock Portfolio Analysis</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Switch
                checked={showSample}
                onCheckedChange={setShowSample}
                id="sample-toggle"
                className="scale-75"
              />
              <Label htmlFor="sample-toggle" className="text-[10px] text-muted-foreground cursor-pointer">Sample Data</Label>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowSettings(true)}>
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-secondary/50 h-8 mb-4">
            <TabsTrigger value="dashboard" className="text-xs h-7 px-3 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Dashboard</TabsTrigger>
            <TabsTrigger value="history" className="text-xs h-7 px-3 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">History</TabsTrigger>
            <TabsTrigger value="schedule" className="text-xs h-7 px-3 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Schedule</TabsTrigger>
          </TabsList>

          {/* ============================================================= */}
          {/* DASHBOARD TAB */}
          {/* ============================================================= */}
          <TabsContent value="dashboard" className="space-y-4 mt-0">
            {/* Top Row: Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Stocks Tracked */}
              <Card className="bg-card border-border">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Stocks Tracked</p>
                      <p className="text-2xl font-semibold mt-0.5 font-mono">{displayTickers.length}</p>
                    </div>
                    <div className="h-9 w-9 rounded bg-primary/10 flex items-center justify-center">
                      <TrendingUp className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {displayTickers.map(t => (
                      <Badge key={t} variant="outline" className="text-[10px] font-mono px-1.5 py-0">{t}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Last Analysis */}
              <Card className="bg-card border-border">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Last Analysis</p>
                      <p className="text-sm mt-1">
                        {displayLatest ? formatDateTime(displayLatest.timestamp) : 'No analyses yet'}
                      </p>
                    </div>
                    <div className="h-9 w-9 rounded bg-[hsl(160,70%,45%)]/10 flex items-center justify-center">
                      <Calendar className="h-4 w-4 text-[hsl(160,70%,45%)]" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {displayHistory.length} total {displayHistory.length === 1 ? 'analysis' : 'analyses'} recorded
                  </p>
                </CardContent>
              </Card>

              {/* Schedule Status */}
              <Card className="bg-card border-border">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Scheduled Run</p>
                      <p className="text-sm mt-1 font-mono">{cronToHuman('0 7 * * *')}</p>
                    </div>
                    <div className="h-9 w-9 rounded bg-[hsl(280,60%,60%)]/10 flex items-center justify-center">
                      <Clock className="h-4 w-4 text-[hsl(280,60%,60%)]" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">{settings.timezone}</p>
                </CardContent>
              </Card>
            </div>

            {/* Error and Status */}
            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" /> {error}
                <button className="ml-auto" onClick={() => setError('')}><X className="h-3 w-3" /></button>
              </div>
            )}
            {statusMsg && (
              <div className="flex items-center gap-2 px-3 py-2 rounded bg-[hsl(160,70%,45%)]/10 border border-[hsl(160,70%,45%)]/20 text-xs text-[hsl(160,70%,45%)]">
                <Check className="h-3.5 w-3.5 flex-shrink-0" /> {statusMsg}
              </div>
            )}

            {/* Run Analysis Button */}
            <div className="flex items-center gap-3">
              <Button
                onClick={runAnalysis}
                disabled={isLoading}
                className="bg-primary text-primary-foreground h-9 px-5 text-sm font-medium"
              >
                {isLoading ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing...</>
                ) : (
                  <><Send className="h-4 w-4 mr-2" /> Run Analysis Now</>
                )}
              </Button>
              {settings.tickers.length === 0 && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" /> Add tickers in Settings to get started
                </span>
              )}
            </div>

            {/* Latest Analysis */}
            {displayLatest ? (
              <Card className="bg-card border-border">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium tracking-tight flex items-center gap-2">
                      <Activity className="h-4 w-4 text-primary" /> Latest Analysis
                    </CardTitle>
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setExpandedLatest(!expandedLatest)}>
                      {expandedLatest ? 'Collapse' : 'View Full Analysis'} {expandedLatest ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
                    </Button>
                  </div>
                  <CardDescription className="text-xs text-muted-foreground mt-0.5">
                    {formatDateTime(displayLatest.timestamp)}
                    {displayLatest.metadata?.model && <span className="ml-2 font-mono">({displayLatest.metadata.model})</span>}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className={expandedLatest ? 'max-h-[600px]' : 'max-h-48 overflow-hidden'}>
                    {renderMarkdown(displayLatest.content)}
                  </ScrollArea>
                  {!expandedLatest && (
                    <div className="relative -mt-12 h-12 bg-gradient-to-t from-card to-transparent pointer-events-none" />
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-card border-border">
                <CardContent className="py-10 text-center">
                  <Activity className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No analysis yet. Click "Run Analysis Now" to generate your first stock briefing.</p>
                  <p className="text-xs text-muted-foreground mt-1">The agent will analyze your configured tickers using real-time market data from Perplexity.</p>
                </CardContent>
              </Card>
            )}

            {/* Ticker Chips */}
            {displayTickers.length > 0 && (
              <Card className="bg-card border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium tracking-tight">Portfolio Tickers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {displayTickers.map((ticker, idx) => {
                      const colors = [
                        { bg: 'bg-[hsl(160,70%,45%)]/15', text: 'text-[hsl(160,70%,50%)]', border: 'border-[hsl(160,70%,45%)]/30' },
                        { bg: 'bg-[hsl(0,75%,55%)]/15', text: 'text-[hsl(0,75%,60%)]', border: 'border-[hsl(0,75%,55%)]/30' },
                        { bg: 'bg-[hsl(220,80%,60%)]/15', text: 'text-[hsl(220,80%,65%)]', border: 'border-[hsl(220,80%,60%)]/30' },
                        { bg: 'bg-[hsl(280,60%,60%)]/15', text: 'text-[hsl(280,60%,65%)]', border: 'border-[hsl(280,60%,60%)]/30' },
                        { bg: 'bg-[hsl(35,85%,55%)]/15', text: 'text-[hsl(35,85%,60%)]', border: 'border-[hsl(35,85%,55%)]/30' },
                      ]
                      const c = colors[idx % colors.length]
                      return (
                        <div key={ticker} className={`flex items-center gap-1.5 px-3 py-1.5 rounded border ${c.bg} ${c.border}`}>
                          <TrendingUp className={`h-3.5 w-3.5 ${c.text}`} />
                          <span className={`text-sm font-mono font-medium ${c.text}`}>{ticker}</span>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ============================================================= */}
          {/* HISTORY TAB */}
          {/* ============================================================= */}
          <TabsContent value="history" className="space-y-3 mt-0">
            {/* Search */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search analyses..."
                  className="pl-8 bg-input border-border text-sm h-8"
                />
              </div>
              <Badge variant="secondary" className="text-xs font-mono px-2 py-1">{filteredHistory.length} results</Badge>
            </div>

            {/* Entries */}
            <ScrollArea className="max-h-[calc(100vh-220px)]">
              <div className="space-y-2">
                {filteredHistory.length === 0 ? (
                  <Card className="bg-card border-border">
                    <CardContent className="py-10 text-center">
                      <Clock className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">
                        {showSample ? 'No matching results' : 'No analysis history yet. Run an analysis to see results here.'}
                      </p>
                      {!showSample && <p className="text-xs text-muted-foreground mt-1">Toggle "Sample Data" to see example entries.</p>}
                    </CardContent>
                  </Card>
                ) : (
                  filteredHistory.map((entry, idx) => (
                    <AnalysisCard key={entry.id} entry={entry} defaultExpanded={idx === 0} />
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* ============================================================= */}
          {/* SCHEDULE TAB */}
          {/* ============================================================= */}
          <TabsContent value="schedule" className="space-y-4 mt-0">
            <SchedulePanel />

            {/* Schedule Info Card */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium tracking-tight">Schedule Configuration</CardTitle>
                <CardDescription className="text-xs text-muted-foreground">Automated daily stock analysis briefing</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground block mb-0.5">Cron Expression</span>
                    <span className="font-mono">0 7 * * *</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground block mb-0.5">Human Readable</span>
                    <span>{cronToHuman('0 7 * * *')}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground block mb-0.5">Timezone</span>
                    <span className="font-mono">{settings.timezone}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground block mb-0.5">Retry Policy</span>
                    <span>3 retries, 300s delay</span>
                  </div>
                </div>
                <Separator />
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground block mb-1">Scheduled Message</span>
                  <p className="text-xs text-muted-foreground bg-secondary/30 p-2 rounded font-mono leading-relaxed">
                    Analyze the following stocks and send a comprehensive morning briefing: {settings.tickers.join(', ')}. Send the analysis report to the configured email address.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Agent Info Footer */}
        <div className="mt-6 mb-4">
          <Card className="bg-card border-border">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`h-2 w-2 rounded-full ${isLoading ? 'bg-[hsl(35,85%,55%)] animate-pulse' : 'bg-[hsl(160,70%,45%)]'}`} />
                  <div>
                    <p className="text-xs font-medium">Stock Analysis Agent</p>
                    <p className="text-[10px] text-muted-foreground font-mono">ID: {AGENT_ID}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0">perplexity/sonar-reasoning-pro</Badge>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">{isLoading ? 'Processing' : 'Ready'}</Badge>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1.5">
                Fetches real-time stock prices, market news, and analyst insights. Synthesizes data into actionable morning briefings with price changes, key news, and recommendations.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
