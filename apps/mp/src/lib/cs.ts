import type { CsAgent } from './types'

function padTime(t: string): string {
  const [h, m] = t.split(':')
  const hh = Number(h)
  const mm = Number(m ?? 0)
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return t
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

/** 与网页演示 `currentCsAgent` 相同：按浏览器本地时间匹配排班，没有人在班就用备用客服。真实接口不走这里，直接读 `/cs-agents/current`。 */
export function pickCurrentAgent(agents: CsAgent[], now = new Date()): CsAgent | null {
  const wd = now.getDay()
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const on = agents.find((a) => !a.isFallback && a.schedule.some((s) => s.weekdays.includes(wd) && hm >= padTime(s.start) && hm < padTime(s.end)))
  return on ?? agents.find((a) => a.isFallback) ?? null
}

const WEEK = '日一二三四五六'

export function scheduleRows(agents: CsAgent[]): { name: string; days: string; time: string }[] {
  return agents.flatMap((a) => (
    a.isFallback
      ? [{ name: a.name, days: '无排班时', time: '—' }]
      : a.schedule.map((s) => ({
        name: a.name,
        days: s.weekdays.map((d) => '周' + (WEEK[d] ?? String(d))).join('、'),
        time: `${s.start}-${s.end}`,
      }))
  ))
}
