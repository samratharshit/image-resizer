import { useState, useCallback, useRef, useEffect } from 'react'
import Head from 'next/head'
import Header from '../components/Header'
import HeroSection from '../components/HeroSection'
import dynamic from 'next/dynamic'
const ImageProcessorPro = dynamic(() => import('../components/ImageProcessorPro'), { ssr: false })
import Features from '../components/Features'
import HowItWorks from '../components/HowItWorks'
import FAQ from '../components/FAQ'
import Footer from '../components/Footer'
import AdBanner from '../components/AdBanner'

export default function Home() {
  const [scrolled, setScrolled] = useState(false)
  const processorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToProcessor = useCallback(() => {
    processorRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  return (
    <>
      <Head>
        <title>Free Image Resizer & Cropper - Resize Images Online | Fast & Easy</title>
        <meta name="description" content="Free online image resizer and cropper. Resize, crop, and convert JPG, PNG, GIF, WebP images instantly. No upload needed - 100% secure browser-based processing." />
        <meta name="keywords" content="image resizer, crop image online, resize image, image compression, bulk resize, free image tools" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        
        {/* Open Graph */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Free Image Resizer & Cropper - Online Tool" />
        <meta property="og:description" content="Resize and crop images instantly in your browser. Free, fast, and secure." />
        <meta property="og:url" content="https://yourdomain.com" />
        
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Free Image Resizer & Cropper" />
        <meta name="twitter:description" content="Resize and crop images instantly in your browser." />
        
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
        <Header scrolled={scrolled} />
        
        {/* Hero with integrated tool access - no scrolling needed */}
        <main className="relative">
          <div className="min-h-screen flex flex-col">
            {/* Compact Hero */}
            <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-purple-700 text-white pt-20 md:pt-8 pb-8 md:pb-12">
              <div className="container mx-auto px-4">
                <div className="text-center max-w-4xl mx-auto">
                  <h1 className="text-3xl md:text-5xl font-bold mb-4">
                    Free Image Resizer & Cropper
                  </h1>
                  <p className="text-lg md:text-xl opacity-95 mb-6">
                    Resize, crop, and convert images instantly in your browser. 100% secure & free.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 text-sm md:text-base">
                    <span className="bg-white/20 backdrop-blur px-4 py-2 rounded-full">✓ No Registration</span>
                    <span className="bg-white/20 backdrop-blur px-4 py-2 rounded-full">✓ Bulk Processing</span>
                    <span className="bg-white/20 backdrop-blur px-4 py-2 rounded-full">✓ Privacy Safe</span>
                    <span className="bg-white/20 backdrop-blur px-4 py-2 rounded-full">✓ Free Forever</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Top Ad - Smaller on mobile */}
            <div className="container mx-auto px-4 mt-4">
              <AdBanner slot="top" className="h-20 md:h-24" />
            </div>

            {/* Main Tool - Immediately Visible */}
            <div className="flex-1 container mx-auto px-2 sm:px-4 py-4 sm:py-6" ref={processorRef}>
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
                {/* Main Content */}
                <div className="lg:col-span-3">
                  <ImageProcessorPro />
                </div>

                {/* Sidebar Ad - Hidden on mobile */}
                <div className="hidden lg:block lg:col-span-1">
                  <div className="sticky top-20">
                    <AdBanner slot="sidebar" className="h-[600px]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Features Section */}
          <Features />

          {/* Middle Ad */}
          <div className="container mx-auto px-4 py-8">
            <AdBanner slot="middle" />
          </div>

          {/* How It Works */}
          <HowItWorks />

          {/* FAQ */}
          <FAQ />

          {/* Footer */}
          <Footer />
        </main>
      </div>
    </>
  )
}
