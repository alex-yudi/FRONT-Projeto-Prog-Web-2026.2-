import { Outlet, ScrollRestoration } from 'react-router'
import Topbar from '@/components/layout/Topbar'

// Layout das telas com Topbar (Figma: componente Topbar 4:7).
export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Topbar />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}
