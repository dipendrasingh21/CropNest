'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function AccessDeniedPage() {
  const router = useRouter()

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-6">
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold text-foreground">Access Denied</h1>
        <p className="text-muted-foreground">
          You don't have permission to access this page.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => router.back()}
          className="px-4 py-2 rounded-lg border border-border hover:bg-secondary transition-colors"
        >
          Go Back
        </button>
        <Link
          href="/overview"
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  )
}
