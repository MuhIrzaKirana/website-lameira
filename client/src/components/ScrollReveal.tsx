import type { CSSProperties, ReactNode } from 'react'
import { useScrollReveal } from '../hooks/useScrollReveal'

export function ScrollReveal({ children, className = '', delayMs = 0, id }: ScrollRevealProps) {
  const { ref, isVisible } = useScrollReveal<HTMLDivElement>()
  const style: CSSProperties | undefined = delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined

  return (
    <div
      id={id}
      ref={ref}
      style={style}
      className={`reveal-block transition-all duration-500 ease-out will-change-[opacity,transform] ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  )
}

interface ScrollRevealProps {
  children: ReactNode
  className?: string
  delayMs?: number
  id?: string
}
