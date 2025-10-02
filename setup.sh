#!/bin/bash

# Setup script for Image Resizer Next.js app

echo "🚀 Setting up Image Resizer Next.js App..."

# Check if .env.local exists
if [ -f .env.local ]; then
    echo "⚠️  .env.local already exists. Skipping..."
else
    echo "📝 Creating .env.local file for development..."
    cat > .env.local << EOL
# Development environment variables
# For production, update these with your real IDs

# Disable ads in development
NEXT_PUBLIC_ENABLE_ADS=false

# Google Analytics (optional)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX

# Google AdSense (required for production)
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
NEXT_PUBLIC_ADSENSE_SLOT_TOP=XXXXXXXXXX
NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR=XXXXXXXXXX
NEXT_PUBLIC_ADSENSE_SLOT_MIDDLE=XXXXXXXXXX
EOL
    echo "✅ Created .env.local with development settings"
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
else
    echo "✅ Dependencies already installed"
fi

echo ""
echo "✨ Setup complete!"
echo ""
echo "To start the development server:"
echo "  npm run dev"
echo ""
echo "The app will run at http://localhost:3000"
echo ""
echo "📌 Note: Ads are disabled in development mode."
echo "   To enable ads, update .env.local with your AdSense IDs"
echo "   and set NEXT_PUBLIC_ENABLE_ADS=true"
