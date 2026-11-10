import Sidebar from "./Sidebar";
import BottomNav from "./BottomNav";
import TopBar from "./TopBar";
import OfflineBanner from "@/components/ui/OfflineBanner";
import { useLanguage } from "@/context/LanguageContext";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import MobileShell from "@/mobile/MobileShell";

export default function AppShell({ children }) {
  const { t } = useLanguage();
  const isDesktop = useIsDesktop();
  if (!isDesktop) return <MobileShell>{children}</MobileShell>;
  return (
    <div className="min-h-dvh lg:flex lg:items-start lg:gap-6 lg:px-6 lg:pt-6">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[var(--color-emerald)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#06070A]"
      >
        {t("topbar.skipToContent")}
      </a>
      <OfflineBanner />
      <Sidebar />
      <BottomNav />

      <main id="main-content" className="flex-1 min-w-0 lg:pr-2 px-4 pt-0 lg:pt-2 pb-28 lg:pb-10 max-w-[1400px] mx-auto">
        <TopBar />
        {children}
      </main>
    </div>
  );
}
