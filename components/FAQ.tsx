import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const faqs = [
    {
      question: 'Is this image resizer really free?',
      answer: 'Yes, our image resizer is 100% free with no hidden costs or premium features. You can resize and crop unlimited images without any restrictions.'
    },
    {
      question: 'What image formats are supported?',
      answer: 'We support all major formats including JPG, PNG, GIF, WebP, and BMP for both input and output. You can also convert between formats.'
    },
    {
      question: 'Is there a file size limit?',
      answer: 'Each image can be up to 50MB. You can process multiple images at once with no limit on the total number.'
    },
    {
      question: 'Do you store my images?',
      answer: 'No, all processing happens in your browser. Your images never leave your device and we have no access to them.'
    },
    {
      question: 'Can I use this on mobile devices?',
      answer: 'Yes! Our tool is fully responsive and works perfectly on smartphones and tablets as well as desktop computers.'
    },
    {
      question: 'How do I crop images?',
      answer: 'Switch to the Crop tab after uploading images, select the image you want to crop, draw a selection box, and click Apply Crop.'
    }
  ]

  return (
    <section id="faq" className="py-16 md:py-20 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-lg text-gray-600">
              Everything you need to know about our image tools
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="bg-white rounded-lg shadow-sm overflow-hidden"
              >
                <button
                  onClick={() => setOpenIndex(openIndex === index ? null : index)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition"
                >
                  <span className="font-semibold text-gray-900">{faq.question}</span>
                  <ChevronDown
                    className={`text-gray-500 transition-transform ${
                      openIndex === index ? 'rotate-180' : ''
                    }`}
                    size={20}
                  />
                </button>
                {openIndex === index && (
                  <div className="px-6 py-4 border-t">
                    <p className="text-gray-600">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
