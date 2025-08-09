import { Metadata } from 'next'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'FitTracker - Your Personal Fitness Companion',
  description: 'Track your workouts, monitor progress, and achieve your fitness goals with our comprehensive fitness tracking app.',
  keywords: ['fitness', 'workout', 'tracker', 'exercise', 'health', 'goals', 'progress'],
  authors: [{ name: 'FitTracker Team' }],
  openGraph: {
    title: 'FitTracker - Your Personal Fitness Companion',
    description: 'Track your workouts, monitor progress, and achieve your fitness goals with our comprehensive fitness tracking app.',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FitTracker - Your Personal Fitness Companion',
    description: 'Track your workouts, monitor progress, and achieve your fitness goals with our comprehensive fitness tracking app.',
  },
  robots: {
    index: true,
    follow: true,
  },
  viewport: {
    width: 'device-width',
    initialScale: 1,
  },
}

/**
 * Home page component that redirects to the dashboard
 * This serves as the entry point for the fitness tracker app
 */
export default function HomePage() {
  // Redirect to dashboard as the main landing page
  redirect('/dashboard')
}