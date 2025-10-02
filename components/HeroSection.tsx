import { ArrowDown } from 'lucide-react'

interface HeroSectionProps {
  onScrollToTool: () => void
}

export default function HeroSection({ onScrollToTool }: HeroSectionProps) {
  return (
    <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-purple-700 text-white py-20 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-5xl mx-auto">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 animate-fade-in">
            Free Image Resizer & Cropper
          </h1>
          <p className="text-xl md:text-2xl opacity-95 mb-8 max-w-3xl mx-auto">
            Resize, crop, and convert images instantly in your browser. No upload needed - 100% secure & private.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 mb-12">
            <span className="bg-white/20 backdrop-blur px-6 py-3 rounded-full font-medium">
              ✨ No Registration
            </span>
            <span className="bg-white/20 backdrop-blur px-6 py-3 rounded-full font-medium">
              🚀 Bulk Processing
            </span>
            <span className="bg-white/20 backdrop-blur px-6 py-3 rounded-full font-medium">
              🔒 100% Private
            </span>
            <span className="bg-white/20 backdrop-blur px-6 py-3 rounded-full font-medium">
              💎 Free Forever
            </span>
          </div>

          <button
            onClick={onScrollToTool}
            className="bg-white text-primary-600 px-8 py-4 rounded-full font-bold text-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all inline-flex items-center gap-2"
          >
            Start Resizing Now
            <ArrowDown className="animate-bounce" size={20} />
          </button>
        </div>
      </div>
    </section>
  )
}
