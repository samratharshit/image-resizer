import Head from 'next/head'
import Header from '../components/Header'
import Footer from '../components/Footer'

export default function Terms() {
  return (
    <>
      <Head>
        <title>Terms of Service - ImagePro</title>
      </Head>
      
      <div className="min-h-screen bg-gray-50">
        <Header scrolled={true} />
        
        <main className="container mx-auto px-4 py-20 max-w-4xl">
          <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
          <p className="text-gray-600 mb-8">Last updated: January 2024</p>
          
          <div className="prose prose-lg max-w-none">
            <h2 className="text-2xl font-semibold mt-8 mb-4">1. Acceptance of Terms</h2>
            <p className="text-gray-700 mb-6">
              By accessing and using ImagePro, you agree to be bound by these Terms of Service.
            </p>
            
            <h2 className="text-2xl font-semibold mt-8 mb-4">2. Use License</h2>
            <p className="text-gray-700 mb-4">You may:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Use the Service to resize and crop your images</li>
              <li>Download and use your processed images without restriction</li>
            </ul>
            <p className="text-gray-700 mb-4">You may not:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>Attempt to reverse engineer or hack the Service</li>
              <li>Use the Service for any illegal purposes</li>
            </ul>
            
            <h2 className="text-2xl font-semibold mt-8 mb-4">3. Disclaimer</h2>
            <p className="text-gray-700 mb-6">
              The Service is provided "AS IS" without warranties of any kind.
            </p>
            
            <h2 className="text-2xl font-semibold mt-8 mb-4">4. Contact</h2>
            <p className="text-gray-700">
              If you have questions about these Terms, contact us at legal@yourdomain.com
            </p>
          </div>
        </main>
        
        <Footer />
      </div>
    </>
  )
}
