'use client'
import { useState, useEffect } from 'react'

function formatCountdown(target: Date): { text: string; urgent: boolean; expired: boolean } {
  const diff = target.getTime() - Date.now()
  if (diff <= 0) return { text: "Time's up", urgent: true, expired: true }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)
  const urgent = diff < 24 * 60 * 60 * 1000
  if (days > 0) return { text: `${days}d ${hours}h ${minutes}m`, urgent, expired: false }
  return { text: `${hours}h ${minutes}m ${seconds}s`, urgent, expired: false }
}

export default function CountdownTimer({ targetDate, label }: { targetDate: Date; label: string }) {
  const [countdown, setCountdown] = useState(formatCountdown(targetDate))

  useEffect(() => {
    const interval = setInterval(() => {
      setCountdown(formatCountdown(targetDate))
    }, 1000)
    return () => clearInterval(interval)
  }, [targetDate])

  return (
    <div className="text-center">
      <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-1">{label}</p>
      <p className={`font-serif text-2xl font-bold ${countdown.urgent ? 'text-[#f87171] animate-glow-pulse' : 'text-[#c9a84c] animate-gold-glow'}`}>
        {countdown.text}
      </p>
    </div>
  )
}
