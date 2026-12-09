import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { Shield, Mic, GitCompare, History, Menu, X } from 'lucide-react'
import { useState } from 'react'

const navigation = [
  { name: 'Home', href: '/', icon: Shield },
  { name: 'Audio Analysis', href: '/analyse', icon: Mic },
  { name: 'Voice Comparison', href: '/compare', icon: GitCompare },
  { name: 'History & Reports', href: '/history', icon: History },
]

export const Layout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border-color bg-white/95 shadow-sm backdrop-blur">
        <div className="container">
          <div className="flex h-[76px] items-center justify-between">
            {/* Logo */}
            <NavLink to="/" className="flex items-center gap-3" aria-label="VOXSHIELD Home">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-blue shadow-md shadow-primary-blue/20">
                <Shield className="h-5 w-5 text-white" strokeWidth={2.2} />
              </div>
              <div>
                <span className="block text-lg font-bold leading-tight tracking-tight text-text-primary">VOXSHIELD</span>
                <span className="hidden text-[11px] font-medium tracking-wide text-text-muted sm:block">AUDIO AUTHENTICITY</span>
              </div>
            </NavLink>

            {/* Desktop Navigation */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
              {navigation.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href))
                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={`
                      flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-150
                      ${isActive
                        ? 'bg-primary-blue/10 text-primary-blue'
                        : 'text-text-secondary hover:bg-bg-primary hover:text-text-primary'}
                    `}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {item.name}
                  </NavLink>
                )
              })}
            </nav>

            {/* Mobile Menu Button */}
            <button
              className="rounded-lg p-2 text-text-secondary transition-colors hover:bg-bg-primary hover:text-text-primary md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav id="mobile-menu" className="border-t border-border-color py-4 md:hidden" aria-label="Mobile navigation">
              <div className="flex flex-col gap-1">
                {navigation.map((item) => {
                  const Icon = item.icon
                  const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href))
                  return (
                    <NavLink
                      key={item.name}
                      to={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`
                        flex items-center gap-3 rounded-lg px-4 py-3 text-base font-medium transition-all duration-150
                        ${isActive
                          ? 'bg-primary-blue/10 text-primary-blue'
                          : 'text-text-secondary hover:bg-bg-primary hover:text-text-primary'}
                      `}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                      {item.name}
                    </NavLink>
                  )
                })}
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full flex-1 py-8 md:py-10">
        <div className="container">
          <div className="min-h-[62vh] rounded-2xl border border-border-color bg-white p-5 shadow-soft md:p-9">
            <Outlet />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-color bg-white py-6">
        <div className="container">
          <div className="flex flex-col items-center justify-between gap-3 text-sm text-text-secondary md:flex-row">
            <p>© 2026 VOXSHIELD. Audio authenticity tools.</p>
            <p className="text-text-muted">
              Not a forensic tool. Results indicate probability, not certainty.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}