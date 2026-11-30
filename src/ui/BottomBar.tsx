import type { ReactNode } from 'react'

/** Bar fixed right on top of the bottom navigation, in thumb reach. Content scrolls under it and fades out at its top edge instead of a hard line. */
export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto w-full max-w-xl bg-bg/95 pt-2 backdrop-blur before:pointer-events-none before:absolute before:inset-x-0 before:-top-4 before:h-4 before:bg-linear-to-t before:from-bg/95 before:to-transparent">
      {children}
    </div>
  )
}
