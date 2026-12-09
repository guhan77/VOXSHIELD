import { Activity, ArrowRight, AudioLines, Fingerprint, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export const Home = () => {
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl border border-border-color bg-gradient-to-br from-white via-white to-blue-50 px-6 py-10 md:px-10 md:py-12">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary-blue/5 blur-3xl" />
        <div className="relative grid gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-center">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold tracking-wide text-primary-blue shadow-sm">
              <span className="h-2 w-2 rounded-full bg-success" />
              AUDIO AUTHENTICITY WORKSPACE
            </div>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-text-primary md:text-5xl">
              Understand the voice.
              <span className="mt-1 block text-primary-blue">Trust the signal.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-text-secondary md:text-lg">
              Analyze recordings for synthetic speech and compare voice samples in one clear, focused workspace.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/analyse"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-blue px-5 py-3 text-sm font-semibold text-white shadow-md shadow-primary-blue/20 transition hover:bg-primary-blue-hover"
              >
                Analyze audio
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/compare"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-color bg-white px-5 py-3 text-sm font-semibold text-text-primary transition hover:border-primary-blue/40 hover:bg-blue-50"
              >
                Compare voices
              </Link>
            </div>
            <p className="mt-5 text-xs text-text-muted">
              Results are probability estimates, not forensic proof.
            </p>
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-soft md:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Your workspace</p>
                  <p className="mt-1 text-lg font-semibold text-text-primary">Voice intelligence</p>
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-primary-blue">
                  <AudioLines className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-6 rounded-xl bg-blue-50/70 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-primary-blue shadow-sm">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-text-primary">A clearer review process</p>
                    <p className="mt-0.5 text-xs text-text-secondary">Upload, inspect, and understand results.</p>
                  </div>
                </div>
                <div className="mt-5 flex h-14 items-center justify-center gap-1.5" aria-hidden="true">
                  {[20, 34, 24, 42, 30, 50, 36, 24, 44, 30, 52, 34, 22, 38, 28, 46, 32, 20].map((height, index) => (
                    <span
                      key={index}
                      className="w-1.5 rounded-full bg-primary-blue/70"
                      style={{ height: `${height}px` }}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border-color p-3">
                  <AudioLines className="h-4 w-4 text-primary-blue" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-text-primary">Speech analysis</p>
                  <p className="mt-0.5 text-xs text-text-muted">Human or synthetic</p>
                </div>
                <div className="rounded-xl border border-border-color p-3">
                  <Fingerprint className="h-4 w-4 text-cyan" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-text-primary">Voice comparison</p>
                  <p className="mt-0.5 text-xs text-text-muted">Compare two samples</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-blue">Explore tools</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">A focused toolkit for audio review</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Link to="/analyse" className="group rounded-xl border border-border-color bg-white p-5 transition hover:-translate-y-0.5 hover:border-primary-blue/40 hover:shadow-soft">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-primary-blue">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-semibold text-text-primary">Synthetic speech analysis</h3>
            <p className="mt-1 text-sm leading-6 text-text-secondary">Review an audio sample and see an estimated likelihood with confidence context.</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-blue">
              Open analysis <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
          </Link>
          <Link to="/compare" className="group rounded-xl border border-border-color bg-white p-5 transition hover:-translate-y-0.5 hover:border-primary-blue/40 hover:shadow-soft">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan/10 text-cyan">
              <Fingerprint className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-semibold text-text-primary">Voice comparison</h3>
            <p className="mt-1 text-sm leading-6 text-text-secondary">Compare two recordings for similarities in voice characteristics.</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-blue">
              Compare samples <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
          </Link>
          <div className="rounded-xl border border-border-color bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-success">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-semibold text-text-primary">Results with context</h3>
            <p className="mt-1 text-sm leading-6 text-text-secondary">Understand uncertainty and practical limitations before drawing conclusions.</p>
          </div>
        </div>
      </section>
    </div>
  )
}
