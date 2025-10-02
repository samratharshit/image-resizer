import '../styles/globals.css'
import type { AppProps } from 'next/app'
import Script from 'next/script'
import Head from 'next/head'
import { useEffect } from 'react'

export default function App({ Component, pageProps }: AppProps) {
  const enableAds = process.env.NEXT_PUBLIC_ENABLE_ADS === 'true'
  const gaId = process.env.NEXT_PUBLIC_GA_ID
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT

  return (
    <>
      <Head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/logo.svg" />
        {/* Animated favicon link (updated at runtime) */}
        <link id="dynamic-favicon" rel="icon" href="/favicon-frame1.svg" type="image/svg+xml" />
      </Head>
      {/* Animate favicon after hydration */}
      {typeof window !== 'undefined' && (
        <>
          {(() => {
            // Use React effect to toggle favicon frames
            // wrapped inline to avoid SSR warnings
            // eslint-disable-next-line react-hooks/rules-of-hooks
            useEffect(() => {
              const frames = ['/favicon-frame1.svg', '/favicon-frame2.svg']
              let i = 0
              const link = document.querySelector('link#dynamic-favicon') as HTMLLinkElement | null
              if (!link) return
              const id = window.setInterval(() => {
                i = (i + 1) % frames.length
                // Cache-bust to force refresh in some browsers
                link.href = `${frames[i]}?t=${Date.now()}`
              }, 800)
              return () => window.clearInterval(id)
            }, [])
            return null
          })()}
        </>
      )}
      {/* Google Analytics */}
      {gaId && gaId !== 'G-XXXXXXXXXX' && (
        <>
          <Script
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}');
            `}
          </Script>
        </>
      )}

      {/* Google AdSense - Only load in production with valid ID */}
      {enableAds && adsenseClient && adsenseClient !== 'ca-pub-XXXXXXXXXXXXXXXX' && (
        <Script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      )}

      <Component {...pageProps} />
    </>
  )
}
