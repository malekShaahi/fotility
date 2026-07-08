import Sidebar from './Sidebar'
import BottomNav from './BottomNav'
import TopBar from './TopBar'

export default function AppShell({ children }) {
  return (
    <div className="min-h-dvh">
      <Sidebar />
      <BottomNav />

      <main className="lg:pl-[124px] lg:pr-8 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28 lg:pb-10 max-w-[1400px] mx-auto">
        <TopBar />
        {children}
      </main>
    </div>
  )
}
