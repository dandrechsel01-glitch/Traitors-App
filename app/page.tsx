import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col">
      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a0808] via-[#0d0d0f] to-[#0d0d0f] pointer-events-none" />
        <div className="relative z-10 max-w-3xl mx-auto animate-fade-in">
          <p className="text-[#5a6272] text-xs uppercase tracking-[0.5em] mb-6">An asynchronous social deduction game</p>
          <h1 className="font-serif text-7xl md:text-9xl font-black uppercase tracking-tight text-[#c9a84c] animate-gold-glow mb-4">
            The Council
          </h1>
          <div className="divider-gold my-8" />
          <p className="text-[#9aa3b2] text-lg md:text-xl leading-relaxed max-w-xl mx-auto mb-10">
            Faithfuls and Traitors. Secret votes. Public accusations.
            The truth will surface — if you survive long enough to tell it.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/create" className="btn-gold text-lg px-10 py-4">
              Create Game
            </Link>
            <Link href="/join" className="btn-ghost text-lg px-10 py-4">
              Join Game
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <p className="text-center text-xs uppercase tracking-[0.5em] text-[#5a6272] mb-12">How It Works</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="council-card p-8 text-center">
              <div className="text-4xl mb-4">👁️</div>
              <h3 className="font-serif text-xl text-[#c9a84c] mb-3">The Council Gathers</h3>
              <p className="text-[#9aa3b2] text-sm leading-relaxed">
                The Moderator assigns secret roles. Most are Faithfuls — but Traitors lurk among you.
                No one knows the truth except the Traitors themselves.
              </p>
            </div>
            <div className="council-card p-8 text-center">
              <div className="text-4xl mb-4">🌙</div>
              <h3 className="font-serif text-xl text-[#c0392b] mb-3">Night Falls</h3>
              <p className="text-[#9aa3b2] text-sm leading-relaxed">
                Each Monday, the Traitors secretly vote to eliminate a Faithful.
                The village sleeps, unaware of the conspiracy unfolding in the shadows.
              </p>
            </div>
            <div className="council-card p-8 text-center">
              <div className="text-4xl mb-4">⚖️</div>
              <h3 className="font-serif text-xl text-[#c9a84c] mb-3">Council Votes</h3>
              <p className="text-[#9aa3b2] text-sm leading-relaxed">
                Each Friday, the murder is revealed. Players discuss on Messenger through the weekend,
                then vote publicly to banish someone. Every vote is visible to all.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-[#2a2a3a] text-center">
        <p className="text-[#5a6272] text-xs">
          Inspired by The Traitors &amp; Mafia · Designed for friends &amp; family
        </p>
      </footer>
    </main>
  )
}
