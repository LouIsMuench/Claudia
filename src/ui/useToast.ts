import { useEffect, useRef, useState } from 'react'

/** Toast state for a page: `say` replaces a running toast and the timer is cleared on unmount. */
export function useToast(ms = 2200) {
  const [text, setText] = useState<string>()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const say = (next: string) => {
    setText(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setText(undefined), ms)
  }
  return { toast: text, say }
}
