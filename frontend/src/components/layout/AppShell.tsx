import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Clock,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react'
import { Suspense, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import { Spinner } from '../ui/Primitives'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { useActiveOwnerBusiness } from '../../features/businesses/hooks/useActiveOwnerBusiness'

interface NavItem {
  to: string
  label: string
  icon: ReactNode
  end?: boolean
}

const WORKSPACE_PREFIXES = ['/client', '/bookings', '/owner', '/admin', '/profile']

export function AppShell() {
  const { user, logout } = useAuth()
  const { businesses, activeBusiness, setSelectedBusinessId } = useActiveOwnerBusiness()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isWorkspaceRoute =
    Boolean(user) && WORKSPACE_PREFIXES.some((prefix) => location.pathname.startsWith(prefix))

  const workspaceItems: NavItem[] = []
  if (user?.role === 'client') {
    workspaceItems.push(
      { to: '/client', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
      { to: '/bookings', label: 'My Bookings', icon: <CalendarCheck2 className="h-4 w-4" /> },
      { to: '/explore', label: 'Discover', icon: <Compass className="h-4 w-4" /> },
      { to: '/profile', label: 'Profile & Security', icon: <UserIcon className="h-4 w-4" /> },
    )
  } else if (user?.role === 'business_owner') {
    workspaceItems.push(
      { to: '/owner', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
      { to: '/owner/calendar', label: 'Calendar', icon: <CalendarDays className="h-4 w-4" /> },
      { to: '/owner/bookings', label: 'Bookings', icon: <ClipboardList className="h-4 w-4" /> },
      { to: '/owner/services', label: 'Services', icon: <BriefcaseBusiness className="h-4 w-4" /> },
      { to: '/owner/working-hours', label: 'Working Hours', icon: <Clock className="h-4 w-4" /> },
      { to: '/owner/statistics', label: 'Statistics', icon: <BarChart3 className="h-4 w-4" /> },
      { to: '/owner/business', label: 'Business Profile', icon: <Building2 className="h-4 w-4" /> },
      { to: '/bookings', label: 'Personal Bookings', icon: <CalendarRange className="h-4 w-4" /> },
      { to: '/profile', label: 'Profile & Security', icon: <UserIcon className="h-4 w-4" /> },
    )
  } else if (user?.role === 'admin') {
    workspaceItems.push(
      { to: '/admin', label: 'Platform Overview', icon: <ShieldCheck className="h-4 w-4" />, end: true },
      { to: '/admin/businesses', label: 'Businesses', icon: <Building2 className="h-4 w-4" /> },
      { to: '/admin/appointments', label: 'Appointments', icon: <CalendarCheck2 className="h-4 w-4" /> },
      { to: '/admin/categories', label: 'Categories', icon: <FolderKanban className="h-4 w-4" /> },
      { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" /> },
      { to: '/profile', label: 'Profile & Security', icon: <UserIcon className="h-4 w-4" /> },
    )
  }

  const dashboardHome =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'business_owner'
        ? '/owner'
        : '/client'

  const handleLogout = async () => {
    await logout()
    setMobileOpen(false)
    navigate('/login')
  }

  if (isWorkspaceRoute && user) {
    return (
      <div className="min-h-screen bg-[#F7F8FA]">
        <div className="mx-auto flex min-h-screen max-w-[1440px]">
          {/* Desktop Sidebar */}
          <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
            <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5">
              <Link to="/" className="flex items-center gap-2.5 font-display font-bold text-zinc-950">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white">
                  <CalendarCheck2 className="h-4 w-4" />
                </span>
                <span className="text-base tracking-tight">Reservly</span>
              </Link>
              <Link
                to="/explore"
                className="rounded-md px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                Public site
              </Link>
            </div>

            {user.role === 'business_owner' && (
              <div className="border-b border-zinc-200 p-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    Active Business
                  </span>
                  <Link
                    to="/owner/business?new=1"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800"
                  >
                    <Plus className="h-3 w-3" />
                    New
                  </Link>
                </div>
                {businesses.length > 0 ? (
                  <select
                    aria-label="Select active business"
                    value={activeBusiness?.id ?? ''}
                    onChange={(e) => setSelectedBusinessId(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-900 focus:border-teal-700 focus:outline-none"
                  >
                    {businesses.map((biz) => (
                      <option key={biz.id} value={biz.id}>
                        {biz.name} ({biz.status})
                      </option>
                    ))}
                  </select>
                ) : (
                  <Link
                    to="/owner/business"
                    className="block rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 text-center text-xs font-medium text-zinc-600 hover:border-teal-700 hover:text-teal-700"
                  >
                    + Create business profile
                  </Link>
                )}
              </div>
            )}

            <nav className="flex-1 space-y-1 p-3">
              {workspaceItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive
                        ? 'bg-zinc-950 text-white shadow-2xs'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                    }`
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="border-t border-zinc-200 p-4">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-800">
                  {user.name
                    .split(' ')
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-900">{user.name}</p>
                  <p className="truncate text-xs text-zinc-500 capitalize">
                    {user.role.replace('_', ' ')}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </div>
          </aside>

          {/* Main Workspace Column */}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-xs lg:hidden">
              <Link to="/" className="flex items-center gap-2 font-display font-bold text-zinc-950">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white">
                  <CalendarCheck2 className="h-4 w-4" />
                </span>
                <span>Reservly</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100"
                aria-label="Toggle workspace menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </header>

            {mobileOpen && (
              <div className="space-y-2 border-b border-zinc-200 bg-white px-4 py-3 lg:hidden">
                {user.role === 'business_owner' && businesses.length > 0 && (
                  <select
                    aria-label="Select active business"
                    value={activeBusiness?.id ?? ''}
                    onChange={(e) => setSelectedBusinessId(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-900"
                  >
                    {businesses.map((biz) => (
                      <option key={biz.id} value={biz.id}>
                        {biz.name} ({biz.status})
                      </option>
                    ))}
                  </select>
                )}
                {workspaceItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
                      }`
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                ))}
                <div className="flex items-center justify-between border-t border-zinc-100 pt-2">
                  <Link
                    to="/explore"
                    onClick={() => setMobileOpen(false)}
                    className="text-xs font-medium text-teal-700"
                  >
                    Browse public directory
                  </Link>
                  <Button variant="outline" size="sm" onClick={handleLogout}>
                    Sign out
                  </Button>
                </div>
              </div>
            )}

            <main className="flex-1 p-4 sm:p-6 lg:p-8">
              <Suspense fallback={<Spinner label="Loading page..." />}>
                <Outlet />
              </Suspense>
            </main>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA]">
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 font-display font-bold text-zinc-950">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white">
                <CalendarCheck2 className="h-4 w-4" />
              </span>
              <span className="text-lg tracking-tight">Reservly</span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950'
                  }`
                }
              >
                Home
              </NavLink>
              <NavLink
                to="/explore"
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950'
                  }`
                }
              >
                Explore Businesses
              </NavLink>
              {user && (
                <Link
                  to={dashboardHome}
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50"
                >
                  Open Workspace
                </Link>
              )}
            </nav>
          </div>

          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <Link
                  to={dashboardHome}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
                >
                  <LayoutDashboard className="h-4 w-4 text-teal-700" />
                  <span>Dashboard</span>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="space-y-1 border-t border-zinc-200 bg-white px-4 py-3 md:hidden">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Home
            </NavLink>
            <NavLink
              to="/explore"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Explore Businesses
            </NavLink>
            <div className="border-t border-zinc-100 pt-2">
              {user ? (
                <div className="flex items-center justify-between px-3 py-2">
                  <Link
                    to={dashboardHome}
                    onClick={() => setMobileOpen(false)}
                    className="text-sm font-semibold text-teal-700"
                  >
                    Open Dashboard
                  </Link>
                  <Button variant="outline" size="sm" onClick={handleLogout}>
                    Sign out
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2 px-3 py-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-700"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-zinc-950 px-3 py-1.5 text-sm font-medium text-white"
                  >
                    Get started
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Suspense fallback={<Spinner label="Loading page..." />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-zinc-500 sm:px-6">
          <div className="flex items-center gap-2 font-medium text-zinc-700">
            <CalendarCheck2 className="h-4 w-4 text-teal-700" />
            <span>Reservly Scheduling Platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/explore" className="hover:text-zinc-900">
              Browse Services
            </Link>
            <Link to="/register" className="hover:text-zinc-900">
              List Your Business
            </Link>
            <Link to="/login" className="hover:text-zinc-900">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
