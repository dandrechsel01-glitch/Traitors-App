import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'The Council — Social Deduction Game',
  description: 'An asynchronous social deduction game inspired by The Traitors and Mafia. Faithfuls must root out the Traitors before it is too late.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'The Council',
  },
  applicationName: 'The Council',
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = {
  themeColor: '#0d0d0f',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
      </head>
      <body className="min-h-screen bg-[#0d0d0f] text-[#c8d0dc] antialiased">
        {children}
      </body>
    </html>
  )
}
