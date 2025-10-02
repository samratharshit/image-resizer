import { useEffect, useState } from 'react'

interface AdBannerProps {
  slot: 'top' | 'middle' | 'sidebar'
  className?: string
}

export default function AdBanner({ slot, className = '' }: AdBannerProps) {
  const [isClient, setIsClient] = useState(false)
  
  // Check if ads are enabled
  const enableAds = process.env.NEXT_PUBLIC_ENABLE_ADS === 'true'
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT
  const adsenseSlot = process.env[`NEXT_PUBLIC_ADSENSE_SLOT_${slot.toUpperCase()}`]
  
  const shouldShowAds = enableAds && 
                        adsenseClient && 
                        adsenseClient !== 'ca-pub-XXXXXXXXXXXXXXXX' &&
                        adsenseSlot &&
                        adsenseSlot !== 'XXXXXXXXXX'

  useEffect(() => {
    setIsClient(true)
    // Only push ads if we have valid configuration
    if (shouldShowAds && typeof window !== 'undefined') {
      try {
        // @ts-ignore
        (window.adsbygoogle = window.adsbygoogle || []).push({})
      } catch (err) {
        console.log('AdSense initialization:', err)
      }
    }
  }, [shouldShowAds])

  const getAdFormat = () => {
    switch (slot) {
      case 'top':
        return { 'data-ad-format': 'horizontal', 'data-full-width-responsive': 'true' }
      case 'sidebar':
        return { 'data-ad-format': 'vertical', 'data-full-width-responsive': 'true' }
      case 'middle':
        return { 'data-ad-format': 'fluid', 'data-ad-layout': 'in-article' }
      default:
        return { 'data-ad-format': 'auto', 'data-full-width-responsive': 'true' }
    }
  }

  // Don't render on server or if ads are disabled
  if (!isClient) return null

  // Show placeholder in development or when ads are disabled
  if (!shouldShowAds) {
    return (
      <div className={`ad-container flex items-center justify-center text-gray-400 bg-gray-100 rounded-lg p-4 ${className}`}>
        <div className="text-center">
          <div className="text-sm font-medium mb-1">Ad Space - {slot}</div>
          <div className="text-xs">Ads will appear here in production</div>
        </div>
      </div>
    )
  }

  return (
    <div className={`ad-container ${className}`}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={adsenseClient}
        data-ad-slot={adsenseSlot}
        {...getAdFormat()}
      />
    </div>
  )
}
