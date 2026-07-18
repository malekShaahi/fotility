import Sidebar from './Sidebar'
import BottomNav from './BottomNav'
import TopBar from './TopBar'

export default function AppShell({ children }) {
  return (
    <div className="min-h-dvh lg:flex lg:items-start lg:gap-6 lg:px-6 lg:pt-6">
      <Sidebar />
      <BottomNav />

      <main className="flex-1 min-w-0 lg:pr-2 px-4 pt-[max(2rem,env(safe-area-inset-top))] lg:pt-2 pb-28 lg:pb-10 max-w-[1400px] mx-auto">
        <TopBar />
        {children}
      </main>
    </div>
  )
}
