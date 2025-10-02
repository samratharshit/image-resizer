export default function HowItWorks() {
  const steps = [
    {
      number: '1',
      title: 'Upload Images',
      description: 'Drag & drop or click to upload one or multiple images'
    },
    {
      number: '2',
      title: 'Choose Action',
      description: 'Select resize, crop, or both. Set your desired dimensions'
    },
    {
      number: '3',
      title: 'Process',
      description: 'Click process and watch your images transform instantly'
    },
    {
      number: '4',
      title: 'Download',
      description: 'Download individually or all as a ZIP file'
    }
  ]

  return (
    <section id="how-it-works" className="py-16 md:py-20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            How It Works
          </h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Four simple steps to perfect images every time
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="text-center">
              <div className="w-16 h-16 bg-primary-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                {step.number}
              </div>
              <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
              <p className="text-gray-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
