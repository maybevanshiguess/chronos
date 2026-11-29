import './globals.css'

export const metadata = {
  title: 'Chronos — Meeting Intelligence',
  description: 'Turn meetings into a continuously evolving knowledge graph.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  )
}