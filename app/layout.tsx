import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'The Council — Social Deduction Game',
  description: 'An asynchronous social deduction game inspired by The Traitors and Mafia. Faithfuls must root out the Traitors before it is too late.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0d0d0f] text-[#c8d0dc] antialiased">
        {children}
      </body>
    </html>
  )
}
