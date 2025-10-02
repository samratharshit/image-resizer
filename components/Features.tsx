import { Shield, Zap, Layers, CheckCircle } from 'lucide-react'

export default function Features() {
  const features = [
    {
      icon: Shield,
      title: '100% Secure',
      description: 'All processing happens in your browser. Your images never leave your device.'
    },
    {
      icon: Zap,
      title: 'Lightning Fast',
      description: 'Instant processing using your device\'s power. No waiting for uploads.'
    },
    {
      icon: Layers,
      title: 'Batch Processing',
      description: 'Resize and crop multiple images at once. Save hours of manual work.'
    },
    {
      icon: CheckCircle,
      title: 'No Watermarks',
      description: 'Your processed images are clean and ready to use anywhere.'
    }
  ]

  return (
    <section id="features" className="py-16 md:py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Why Choose Our Image Tools?
          </h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Professional-grade image processing right in your browser. No software installation needed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <div
                key={index}
                className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow"
              >
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                  <Icon className="text-primary-600" size={24} />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
