import Head from 'next/head'
import Header from '../components/Header'
import Footer from '../components/Footer'

export default function Privacy() {
  return (
    <>
      <Head>
        <title>Privacy Policy - ImagePro</title>
      </Head>
      
      <div className="min-h-screen bg-gray-50">
        <Header scrolled={true} />
        
        <main className="container mx-auto px-4 py-20 max-w-4xl">
          <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>
          <p className="text-gray-600 mb-8">Last updated: January 2024</p>
          
          <div className="prose prose-lg max-w-none">
            <h2 className="text-2xl font-semibold mt-8 mb-4">1. Information We Collect</h2>
            <p className="text-gray-700 mb-4">
              ImagePro is designed with your privacy in mind. We collect minimal information:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Usage Data: We use Google Analytics to collect anonymous usage statistics</li>
              <li>No Image Data: Your images are processed entirely in your browser</li>
              <li>Cookies: We use cookies for analytics and advertising purposes only</li>
            </ul>
            
            <h2 className="text-2xl font-semibold mt-8 mb-4">2. How We Process Your Images</h2>
            <p className="text-gray-700 mb-4">
              All image processing occurs locally in your web browser. Your images:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Are never uploaded to our servers</li>
              <li>Are never stored anywhere online</li>
              <li>Remain completely private and secure</li>
              <li>Are processed using your device's resources</li>
            </ul>
            
            <h2 className="text-2xl font-semibold mt-8 mb-4">3. Third-Party Services</h2>
            <p className="text-gray-700 mb-4">We use the following third-party services:</p>
            <ul className="list-disc pl-6 mb-6">
              <li>Google Analytics: For understanding website usage patterns</li>
              <li>Google AdSense: For displaying advertisements</li>
            </ul>
            
            <h2 className="text-2xl font-semibold mt-8 mb-4">4. Contact Us</h2>
            <p className="text-gray-700">
              If you have any questions about this Privacy Policy, please contact us at privacy@yourdomain.com
            </p>
          </div>
        </main>
        
        <Footer />
      </div>
    </>
  )
}
