import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'GUARDIAN-X | Emergency 3D Tracking',
  description: '3D Indoor Personnel Tracking for Emergency Response',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="scanline-overlay" />
        {children}
      </body>
    </html>
  )
}
