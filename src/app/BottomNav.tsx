import { NavLink } from 'react-router'
import { Icon, type IconName } from '../ui/Icon'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Heute', icon: 'today' },
  { to: '/schrank', label: 'Schrank', icon: 'wardrobe' },
  { to: '/kombinieren', label: 'Kombinieren', icon: 'combine' },
  { to: '/claudia', label: 'Claudia', icon: 'chat' },
  { to: '/mehr', label: 'Mehr', icon: 'more' },
]

export function BottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      aria-label="Hauptnavigation"
    >
      <ul className="mx-auto flex max-w-xl">
        {TABS.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  isActive ? 'text-accent' : 'text-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-14 place-items-center rounded-full ${isActive ? 'bg-accent-soft' : ''}`}>
                    <Icon name={tab.icon} />
                  </span>
                  {tab.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
