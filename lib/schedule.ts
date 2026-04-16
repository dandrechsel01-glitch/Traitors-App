import { format, addDays, setHours, setMinutes, setSeconds, setMilliseconds } from 'date-fns'
import { toZonedTime, fromZonedTime, formatInTimeZone } from 'date-fns-tz'

const CST = 'America/Chicago'

export type PhaseDeadline = {
  label: string
  deadline: Date
  status: 'upcoming' | 'active' | 'closed'
  phase: string
}

export function getWeeklySchedule(referenceDate: Date = new Date()): PhaseDeadline[] {
  const now = referenceDate
  const zonedNow = toZonedTime(now, CST)

  const dayOfWeek = zonedNow.getDay() // 0=Sun, 1=Mon, ..., 6=Sat
  const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1

  let monday = new Date(zonedNow)
  monday.setDate(monday.getDate() - daysFromMonday)
  monday = setHours(setMinutes(setSeconds(setMilliseconds(monday, 0), 0), 0), 0)
  const mondayUTC = fromZonedTime(monday, CST)

  const fridayCST = new Date(monday)
  fridayCST.setDate(monday.getDate() + 4)
  const fridayUTC = fromZonedTime(fridayCST, CST)

  const sundayEndCST = new Date(monday)
  sundayEndCST.setDate(monday.getDate() + 6)
  sundayEndCST.setHours(23)
  sundayEndCST.setMinutes(59)
  sundayEndCST.setSeconds(59)
  const sundayEndUTC = fromZonedTime(sundayEndCST, CST)

  const deadlines: PhaseDeadline[] = [
    {
      label: 'Night Phase — Traitors submit murder vote',
      deadline: mondayUTC,
      phase: 'night',
      status: 'upcoming',
    },
    {
      label: 'Day Phase — Murder announced, banishment voting opens',
      deadline: fridayUTC,
      phase: 'day',
      status: 'upcoming',
    },
    {
      label: 'Voting Closes',
      deadline: sundayEndUTC,
      phase: 'vote_close',
      status: 'upcoming',
    },
  ]

  return deadlines.map(d => {
    let status: 'upcoming' | 'active' | 'closed'
    if (now < d.deadline) {
      status = 'upcoming'
    } else {
      status = 'closed'
    }
    return { ...d, status }
  })
}

export function getNextDeadline(phase: string, referenceDate: Date = new Date()): Date {
  const schedule = getWeeklySchedule(referenceDate)
  if (phase === 'night') {
    return schedule.find(d => d.phase === 'day')\!.deadline
  }
  if (phase === 'day' || phase === 'vote') {
    return schedule.find(d => d.phase === 'vote_close')\!.deadline
  }
  // Default: next Monday
  const nextMonday = new Date(referenceDate)
  nextMonday.setDate(nextMonday.getDate() + (8 - nextMonday.getDay()) % 7 || 7)
  nextMonday.setHours(6, 0, 0, 0) // Monday midnight CST = 6am UTC
  return nextMonday
}

export function formatCountdown(targetDate: Date, fromDate: Date = new Date()): string {
  const diff = targetDate.getTime() - fromDate.getTime()
  if (diff <= 0) return "Time's up"
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)
  if (days > 0) return `${days}d ${hours}h ${minutes}m`
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  return `${minutes}m ${seconds}s`
}

export function formatCSTDate(date: Date): string {
  return formatInTimeZone(date, CST, "EEEE, MMM d 'at' h:mm a zzz")
}
