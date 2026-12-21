import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '../styles/design.css'
import '../styles/room.css'

export const metadata: Metadata = {
  title: 'Sean’s Desk • Sean Quiteles',
  icons: { icon: '/assets/icons/sean-pc.png' }
}
export const viewport: Viewport = { themeColor: '#19162f' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>
}
