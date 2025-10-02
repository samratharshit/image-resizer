import { useState } from 'react'
import { Menu, X, Image } from 'lucide-react'

interface HeaderProps {
  scrolled: boolean
}

export default function Header({ scrolled }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className={`fixed top-0 w-full z-50 transition-all ${
      scrolled ? 'bg-white/95 backdrop-blur shadow-md' : 'bg-transparent'
    }`}>
      <nav className="container mx-auto px-4">
        <div className="flex justify-between items-center h-14 sm:h-16">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="ImagePro logo" className="w-8 h-8" />
            <span className={`font-bold text-xl ${scrolled ? 'text-gray-900' : 'text-white'}`}>
              ImagePro
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <a href="#features" className={`hover:text-primary-600 transition ${scrolled ? 'text-gray-600' : 'text-white/90'}`}>
              Features
            </a>
            <a href="#how-it-works" className={`hover:text-primary-600 transition ${scrolled ? 'text-gray-600' : 'text-white/90'}`}>
              How It Works
            </a>
            <a href="#faq" className={`hover:text-primary-600 transition ${scrolled ? 'text-gray-600' : 'text-white/90'}`}>
              FAQ
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden ${scrolled ? 'text-gray-900' : 'text-white'}`}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t">
            <div className="py-4 space-y-2">
              <a href="#features" className="block px-4 py-2 text-gray-600 hover:bg-gray-100">
                Features
              </a>
              <a href="#how-it-works" className="block px-4 py-2 text-gray-600 hover:bg-gray-100">
                How It Works
              </a>
              <a href="#faq" className="block px-4 py-2 text-gray-600 hover:bg-gray-100">
                FAQ
              </a>
            </div>
          </div>
        )}
      </nav>
    </header>
  )
}
