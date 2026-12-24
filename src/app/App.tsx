import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { useSetting } from '../features/settings/useSetting'
import { Onboarding } from '../features/onboarding/Onboarding'
import { BackupPage } from '../features/backup/BackupPage'
import { DeclutterPage } from '../features/declutter/DeclutterPage'
import { StatsPage } from '../features/stats/StatsPage'
import { CalendarPage } from '../features/calendar/CalendarPage'
import { BodyPage } from '../features/body/BodyPage'
import { DayMemoryPage } from '../features/calendar/DayMemoryPage'
import { TripPage } from '../features/trips/TripPage'
import { PackingPage } from '../features/trips/PackingPage'
import { ChatPage } from '../features/chat/ChatPage'
import { CombinePage } from '../features/combine/CombinePage'
import { LookbookPage } from '../features/lookbook/LookbookPage'
import { MorePage } from '../features/settings/MorePage'
import { DislikedPage } from '../features/disliked/DislikedPage'
import { MemoryPage } from '../features/memory/MemoryPage'
import { ColorTypePage } from '../features/profile/ColorTypePage'
import { StylePage } from '../features/style/StylePage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { ShopCheckPage } from '../features/shopcheck/ShopCheckPage'
import { AvatarPage } from '../features/tryon/AvatarPage'
import { TryOnPage } from '../features/tryon/TryOnPage'
import { TodayPage } from '../features/today/TodayPage'
import { ItemDetailPage } from '../features/wardrobe/ItemDetailPage'
import { ReviewPage } from '../features/wardrobe/ReviewPage'
import { WardrobePage } from '../features/wardrobe/WardrobePage'
import { BottomNav } from './BottomNav'
import { useHardwareBack } from './useHardwareBack'
import { useTripNotifications } from '../features/trips/useTripNotifications'

// Development only: background-removal comparison, reachable even before onboarding.
const CutoutCompare = import.meta.env.DEV ? lazy(() => import('../dev/CutoutCompare')) : undefined

export function App() {
  const onboarded = useSetting<boolean>('onboarded')
  useHardwareBack()
  useTripNotifications()
  const { pathname } = useLocation()
  if (CutoutCompare && pathname === '/dev/freistellen')
    return (
      <Suspense>
        <CutoutCompare />
      </Suspense>
    )
  if (onboarded === undefined) return null
  if (!onboarded) return <Onboarding />
  return (
    <div className="min-h-dvh pb-[calc(4rem+env(safe-area-inset-bottom))]">
      <main>
        <Routes>
          <Route index element={<TodayPage />} />
          <Route path="schrank" element={<WardrobePage />} />
          <Route path="schrank/pruefen" element={<ReviewPage />} />
          <Route path="schrank/:id" element={<ItemDetailPage />} />
          <Route path="kombinieren" element={<CombinePage />} />
          <Route path="claudia" element={<ChatPage />} />
          <Route path="mehr" element={<MorePage />} />
          <Route path="mehr/lookbook" element={<LookbookPage />} />
          <Route path="mehr/shop-check" element={<ShopCheckPage />} />
          <Route path="mehr/einstellungen" element={<SettingsPage />} />
          <Route path="anprobe" element={<TryOnPage />} />
          <Route path="mehr/avatar" element={<AvatarPage />} />
          <Route path="mehr/farbtyp" element={<ColorTypePage />} />
          <Route path="mehr/figur" element={<BodyPage />} />
          <Route path="mehr/stil" element={<StylePage />} />
          <Route path="mehr/claudia" element={<MemoryPage />} />
          <Route path="mehr/abgelehnt" element={<DislikedPage />} />
          <Route path="mehr/backup" element={<BackupPage />} />
          <Route path="mehr/zahlen" element={<StatsPage />} />
          <Route path="mehr/ausmisten" element={<DeclutterPage />} />
          <Route path="kalender" element={<CalendarPage />} />
          <Route path="kalender/reise/neu" element={<TripPage />} />
          <Route path="kalender/reise/:id" element={<TripPage />} />
          <Route path="kalender/reise/:id/packliste" element={<PackingPage />} />
          <Route path="kalender/erinnerung/:id" element={<DayMemoryPage />} />
          <Route path="*" element={<TodayPage />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  )
}
