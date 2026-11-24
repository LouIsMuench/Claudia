import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { backButton } from '../platform'

/** Android back: back in the app's history; on a page without history go to Today; only Today leaves the app. */
export function useHardwareBack() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(
    () =>
      backButton.subscribe((canGoBack) => {
        if (canGoBack) navigate(-1)
        else if (pathname !== '/') navigate('/', { replace: true })
        else backButton.exit()
      }),
    [navigate, pathname],
  )
}
