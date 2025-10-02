import { useState, useCallback, useRef, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { 
  Download, Trash2, Upload, Crop as CropIcon, Maximize, 
  Image as ImageIcon, Settings, X, Eye, EyeOff, 
  ZoomIn, ZoomOut, RotateCw, Grid3x3, Check,
  Maximize2, Square, Monitor, Smartphone, ArrowRight,
  FileImage, Sparkles, Info, HelpCircle, ChevronRight, Circle, Plus
} from 'lucide-react'
import JSZip from 'jszip'

interface ProcessedImage {
  id: string
  name: string
  originalUrl: string
  processedUrl?: string
  originalFile: File
  width: number
  height: number
  size: number
  newWidth?: number
  newHeight?: number
  newSize?: number
  previewUrl?: string
}

const ASPECT_RATIOS = [
  { name: 'Free', value: undefined, icon: Maximize2 },
  { name: '1:1', value: 1, icon: Square },
  { name: '16:9', value: 16/9, icon: Monitor },
  { name: '4:3', value: 4/3, icon: Monitor },
  { name: '9:16', value: 9/16, icon: Smartphone },
  { name: '3:4', value: 3/4, icon: Smartphone },
]

export default function ImageProcessorPro() {
  const [images, setImages] = useState<ProcessedImage[]>([])
  const [activeTab, setActiveTab] = useState<'upload' | 'resize' | 'crop' | 'circle'>('upload')
  const [processing, setProcessing] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [livePreview, setLivePreview] = useState(true)
  const [showOriginal, setShowOriginal] = useState(false)
  const [showUploadModal, setShowUploadModal] = useState(false)
  
  // Resize settings
  const [resizeMode, setResizeMode] = useState<'dimensions' | 'percentage'>('dimensions')
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [percentage, setPercentage] = useState('50')
  const [maintainRatio, setMaintainRatio] = useState(true)
  const [outputFormat, setOutputFormat] = useState('original')
  const [quality, setQuality] = useState(85)

  // Crop settings
  const [crop, setCrop] = useState<Crop>()
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>()
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(undefined)
  const imgRef = useRef<HTMLImageElement>(null)

  // Circle crop settings
  const [circleCrop, setCircleCrop] = useState<Crop>()
  const [circleCompletedCrop, setCircleCompletedCrop] = useState<PixelCrop>()
  const circleImgRef = useRef<HTMLImageElement>(null)
  const [circlePreviewUrl, setCirclePreviewUrl] = useState<string | null>(null)
  const [circleLock, setCircleLock] = useState<boolean>(true) // when true keep 1:1 circle, else ellipse

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newImages = acceptedFiles.map(file => {
      return new Promise<ProcessedImage>((resolve) => {
        const reader = new FileReader()
        reader.onload = (e) => {
          const img = new Image()
          img.onload = () => {
            resolve({
              id: Math.random().toString(36).substr(2, 9),
              name: file.name,
              originalUrl: e.target?.result as string,
              originalFile: file,
              width: img.width,
              height: img.height,
              size: file.size
            })
          }
          img.src = e.target?.result as string
        }
        reader.readAsDataURL(file)
      })
    })

    Promise.all(newImages).then(imgs => {
      const prevImages = [...images]
      const allImages = [...prevImages, ...imgs]
      setImages(allImages)
      
      // Always select the first image if none selected
      if (!selectedImage && imgs.length > 0) {
        setSelectedImage(imgs[0].id)
      }
      
      // Auto-switch to resize tab after first successful upload
      if (imgs.length > 0 && activeTab === 'upload') {
        setActiveTab('resize')
      }
      
      setShowUploadModal(false)
    })
  }, [selectedImage, images, activeTab])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp', '.bmp']
    },
    maxSize: 100 * 1024 * 1024, // 100MB limit - safe for client-side processing
    noClick: false
  })

  // Auto-select first image if none selected
  useEffect(() => {
    if (images.length > 0 && !selectedImage) {
      setSelectedImage(images[0].id)
    }
  }, [images])

  // Live preview generation with blob size computation
  useEffect(() => {
    if (!livePreview || activeTab !== 'resize' || !selectedImage) return

    const timer = setTimeout(() => {
      const imgMeta = images.find(i => i.id === selectedImage)
      if (!imgMeta) return

      const image = new Image()
      image.onload = () => {
        let newW: number, newH: number

        if (resizeMode === 'percentage') {
          const scale = parseInt(percentage || '100') / 100
          newW = Math.max(1, Math.round(image.width * scale))
          newH = Math.max(1, Math.round(image.height * scale))
        } else {
          if (maintainRatio) {
            const ratio = image.width / image.height
            if (width && !height) {
              const w = parseInt(width)
              newW = isNaN(w) ? image.width : w
              newH = Math.max(1, Math.round(newW / ratio))
            } else if (!width && height) {
              const h = parseInt(height)
              newH = isNaN(h) ? image.height : h
              newW = Math.max(1, Math.round(newH * ratio))
            } else if (width && height) {
              // prioritize width when both provided
              const w = parseInt(width)
              newW = isNaN(w) ? image.width : w
              newH = Math.max(1, Math.round(newW / ratio))
            } else {
              newW = image.width
              newH = image.height
            }
          } else {
            const w = width ? parseInt(width) : image.width
            const h = height ? parseInt(height) : image.height
            newW = isNaN(w) ? image.width : w
            newH = isNaN(h) ? image.height : h
          }
        }

        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')!
        canvas.width = newW
        canvas.height = newH
        ctx.imageSmoothingEnabled = true
        ;(ctx as any).imageSmoothingQuality = 'high'
        ctx.drawImage(image, 0, 0, newW, newH)

        const mime = outputFormat === 'original'
          ? imgMeta.originalFile.type
          : (outputFormat === 'jpeg' ? 'image/jpeg' : outputFormat === 'png' ? 'image/png' : 'image/webp')

        canvas.toBlob((blob) => {
          if (!blob) return
          const url = URL.createObjectURL(blob)
          setImages(prev => prev.map(it => {
            if (it.id !== selectedImage) return it
            // Revoke previous preview URL to avoid leaks
            if (it.previewUrl && it.previewUrl.startsWith('blob:')) {
              try { URL.revokeObjectURL(it.previewUrl) } catch {}
            }
            return { ...it, previewUrl: url, newWidth: newW, newHeight: newH, newSize: blob.size }
          }))
        }, mime, Math.min(1, Math.max(0.1, quality / 100)))
      }
      image.src = imgMeta.originalUrl
    }, 250)

    return () => clearTimeout(timer)
  }, [livePreview, activeTab, selectedImage, images, width, height, percentage, resizeMode, maintainRatio, outputFormat, quality])

  // Circle/Ellipse preview generation when selection completes
  useEffect(() => {
    if (activeTab !== 'circle' || !circleCompletedCrop || !circleImgRef.current || !selectedImage) return
    const img = circleImgRef.current
    const scaleX = img.naturalWidth / img.width
    const scaleY = img.naturalHeight / img.height
    const canvas = document.createElement('canvas')
    const targetW = circleLock
      ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
      : Math.max(1, Math.round(circleCompletedCrop.width * scaleX))
    const targetH = circleLock
      ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
      : Math.max(1, Math.round(circleCompletedCrop.height * scaleY))
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, targetW, targetH)
    ctx.save()
    ctx.beginPath()
    const rPrev = Math.min(targetW, targetH) / 2
    // stadium (rounded-rectangle) clip matching the visual selector
    ctx.moveTo(rPrev, 0)
    ctx.lineTo(targetW - rPrev, 0)
    ctx.arc(targetW - rPrev, rPrev, rPrev, -Math.PI / 2, 0)
    ctx.lineTo(targetW, targetH - rPrev)
    ctx.arc(targetW - rPrev, targetH - rPrev, rPrev, 0, Math.PI / 2)
    ctx.lineTo(rPrev, targetH)
    ctx.arc(rPrev, targetH - rPrev, rPrev, Math.PI / 2, Math.PI)
    ctx.lineTo(0, rPrev)
    ctx.arc(rPrev, rPrev, rPrev, Math.PI, 1.5 * Math.PI)
    ctx.closePath()
    ctx.clip()
    ctx.imageSmoothingEnabled = true
    ;(ctx as any).imageSmoothingQuality = 'high'
    // Center crop square area
    const sx = (circleCompletedCrop.x * scaleX)
    const sy = (circleCompletedCrop.y * scaleY)
    const sW = circleLock
      ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
      : Math.max(1, circleCompletedCrop.width * scaleX)
    const sH = circleLock
      ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
      : Math.max(1, circleCompletedCrop.height * scaleY)
    ctx.drawImage(img, sx, sy, sW, sH, 0, 0, targetW, targetH)
    ctx.restore()
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      setCirclePreviewUrl(prev => {
        if (prev && prev.startsWith('blob:')) {
          try { URL.revokeObjectURL(prev) } catch {}
        }
        return url
      })
    }, 'image/png')
  }, [activeTab, circleCompletedCrop, selectedImage, circleLock])

  // Set initial crop and enforce aspect based on circle lock to avoid inconsistent defaults
  useEffect(() => {
    if (activeTab !== 'circle') return
    const img = circleImgRef.current
    if (!img) return

    if (circleLock) {
      // Force a centered square crop when lock is on
      const widthPct = Math.min(95, Math.max(20, circleCrop?.width ?? 85))
      const newCrop = centerCrop(
        makeAspectCrop(
          { unit: '%', width: widthPct },
          1,
          img.naturalWidth,
          img.naturalHeight
        ),
        img.naturalWidth,
        img.naturalHeight
      )
      setCircleCrop(newCrop)
    } else {
      // If unlocked and no crop exists yet, set a wide capsule default once
      if (!circleCrop || !circleCrop.width || !circleCrop.height) {
        const base = { unit: '%', width: 85, height: 45 } as any
        const centered = centerCrop(base, img.naturalWidth, img.naturalHeight)
        setCircleCrop(centered)
      }
    }
    setCircleCompletedCrop(undefined)
  }, [activeTab, selectedImage, circleLock])

  // Live preview effect
  useEffect(() => {
    if (!livePreview || !selectedImage || activeTab !== 'resize') return
    
    const debounce = setTimeout(() => {
      generatePreview()
    }, 300)
    
    return () => clearTimeout(debounce)
  }, [width, height, percentage, resizeMode, quality, outputFormat, selectedImage, livePreview, activeTab])

  const generatePreview = async () => {
    if (!selectedImage) return
    
    const img = images.find(i => i.id === selectedImage)
    if (!img) return

    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const image = new Image()
    
    image.onload = () => {
      let newWidth: number, newHeight: number
      
      if (resizeMode === 'percentage') {
        const scale = parseInt(percentage) / 100
        newWidth = Math.round(image.width * scale)
        newHeight = Math.round(image.height * scale)
      } else {
        if (maintainRatio) {
          const ratio = image.width / image.height
          if (width && !height) {
            newWidth = parseInt(width)
            newHeight = Math.round(newWidth / ratio)
          } else if (!width && height) {
            newHeight = parseInt(height)
            newWidth = Math.round(newHeight * ratio)
          } else if (width && height) {
            // When both are provided and maintain ratio is on, prioritize width
            newWidth = parseInt(width)
            newHeight = Math.round(newWidth / ratio)
          } else {
            newWidth = image.width
            newHeight = image.height
          }
        } else {
          newWidth = parseInt(width) || image.width
          newHeight = parseInt(height) || image.height
        }
      }
      
      canvas.width = newWidth
      canvas.height = newHeight
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, newWidth, newHeight)
      
      const previewUrl = canvas.toDataURL(
        outputFormat === 'original' ? img.originalFile.type : `image/${outputFormat}`,
        quality / 100
      )
      
      setImages(prev => prev.map(i => 
        i.id === selectedImage 
          ? { ...i, previewUrl, newWidth, newHeight }
          : i
      ))
    }
    
    image.src = img.originalUrl
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const EmptyState = ({ tab }: { tab: string }) => {
    const messages = {
      upload: {
        icon: Upload,
        title: 'Start by uploading images',
        desc: 'Drag and drop your images here or click to browse',
        action: 'Choose Images',
      },
      resize: {
        icon: Maximize,
        title: 'No images to resize',
        desc: 'Upload some images first to start resizing',
        action: 'Upload Images',
      },
      crop: {
        icon: CropIcon,
        title: 'No images to crop',
        desc: 'Upload images to start cropping and editing',
        action: 'Upload Images',
      },
      circle: {
        icon: Circle,
        title: 'No images to circle-crop',
        desc: 'Upload images to create circular avatars and profile pictures',
        action: 'Upload Images',
      },
    }

    const config = messages[tab as keyof typeof messages]
    const Icon = config.icon

    return (
      <div className="flex flex-col items-center justify-center py-16 px-4">
        <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mb-4">
          <Icon className="w-10 h-10 text-primary-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">{config.title}</h3>
        <p className="text-gray-500 mb-6 text-center max-w-sm">{config.desc}</p>
        <button
          onClick={() => document.getElementById('file-input')?.click()}
          className="btn-primary flex items-center gap-2"
        >
          <Upload size={20} />
          {config.action}
        </button>
      </div>
    )
  }

  const ImageGallery = () => (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-700">Your Images ({images.length})</h3>
        <button
          onClick={() => document.getElementById('file-input')?.click()}
          className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
        >
          <Plus size={16} />
          Add More
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {images.map(img => (
          <div
            key={img.id}
            className={`relative flex-shrink-0 group ${
              selectedImage === img.id ? 'ring-2 ring-primary-500 rounded-lg' : ''
            }`}
          >
            <button
              onClick={() => setSelectedImage(img.id)}
              className="relative"
            >
              <img 
                src={img.processedUrl || img.originalUrl} 
                alt={img.name}
                className="w-20 h-20 object-cover rounded-lg"
              />
              {/* Processed Indicator */}
              {img.processedUrl && (
                <div className="absolute bottom-0 left-0 right-0 bg-green-600 text-white text-xs px-1 py-0.5 rounded-b-lg text-center">
                  ✓
                </div>
              )}
            </button>
            
            {/* Actions overlay */}
            <div className="absolute top-1 right-1 flex gap-1 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-150">
              {/* Download if processed */}
              {img.processedUrl && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    const link = document.createElement('a')
                    link.download = `processed_${img.name}`
                    link.href = img.processedUrl
                    link.click()
                  }}
                  className="bg-green-600 text-white rounded-full p-1 hover:bg-green-700 transition"
                  title="Download"
                >
                  <Download size={12} />
                </button>
              )}
              
              {/* Delete button */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setImages(prev => prev.filter(i => i.id !== img.id))
                  if (selectedImage === img.id) {
                    const remaining = images.filter(i => i.id !== img.id)
                    setSelectedImage(remaining.length > 0 ? remaining[0].id : null)
                  }
                }}
                className="bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition"
                title="Remove"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Always-visible upload input */}
      <input
        id="file-input"
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => {
          const files = Array.from(e.target.files || [])
          onDrop(files)
        }}
        className="hidden"
      />

      {/* Tool Tabs - Always Accessible */}
      <div className="border-b bg-gradient-to-r from-gray-50 to-white px-4 sm:px-6">
        <div className="flex items-center justify-between">
          <div className="flex gap-1 sm:gap-2">
            {[
              { id: 'upload', label: 'Upload', icon: Upload },
              { id: 'resize', label: 'Resize', icon: Maximize },
              { id: 'crop', label: 'Crop', icon: CropIcon },
              { id: 'circle', label: 'Circle Crop', icon: Circle }
            ].map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any)
                    // Auto-select first image when switching to resize/crop tab if none selected
                    if ((tab.id === 'resize' || tab.id === 'crop') && images.length > 0 && !selectedImage) {
                      setSelectedImage(images[0].id)
                    }
                  }}
                  className={`relative px-4 sm:px-6 py-3 sm:py-4 font-medium text-sm sm:text-base transition-all ${
                    isActive
                      ? 'text-primary-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>{tab.label}</span>
                    {tab.id !== 'upload' && images.length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary-100 text-primary-700 rounded-full">
                        {images.length}
                      </span>
                    )}
                  </div>
                  {isActive && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600" />
                  )}
                </button>
              )
            })}
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            {/* Add Images button visible on resize/crop tabs */}
            {(activeTab === 'resize' || activeTab === 'crop' || activeTab === 'circle') && images.length > 0 && (
              <button
                onClick={() => document.getElementById('file-input')?.click()}
                className="flex items-center gap-1 px-3 py-1 bg-primary-100 text-primary-700 rounded-md text-sm transition hover:bg-primary-200"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">Add Images</span>
              </button>
            )}
            
            {activeTab === 'resize' && images.length > 0 && (
              <button
                onClick={() => setLivePreview(!livePreview)}
                className={`flex items-center gap-1 px-3 py-1 rounded-md text-sm transition ${
                  livePreview ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {livePreview ? <Eye size={16} /> : <EyeOff size={16} />}
                <span className="hidden sm:inline">Live Preview</span>
              </button>
            )}
            
            {images.length > 0 && (
              <button
                onClick={() => {
                  if (confirm('Clear all images?')) {
                    setImages([])
                    setSelectedImage(null)
                  }
                }}
                className="text-gray-400 hover:text-red-500 transition p-1"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {/* Upload Tab */}
        {activeTab === 'upload' && (
          <div>
            {images.length > 0 && <ImageGallery />}
            
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 sm:p-12 text-center cursor-pointer transition-all ${
                isDragActive 
                  ? 'border-primary-500 bg-primary-50 scale-[1.02]' 
                  : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
              }`}
            >
              <input {...getInputProps()} />
              
              <div className="flex justify-center mb-4">
                <div className="relative">
                  <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center">
                    <Upload className="w-10 h-10 text-primary-600" />
                  </div>
                  {isDragActive && (
                    <div className="absolute inset-0 animate-ping w-20 h-20 bg-primary-400 rounded-full opacity-20" />
                  )}
                </div>
              </div>

              <h3 className="text-lg sm:text-xl font-semibold mb-2 text-gray-900">
                {isDragActive ? 'Drop your images here' : 'Drag & drop images or click to browse'}
              </h3>
              <p className="text-sm sm:text-base text-gray-500 mb-4">
                Supports JPG, PNG, GIF, WebP, BMP up to 100MB
              </p>
              
              <div className="flex flex-wrap justify-center gap-2 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <Sparkles size={14} />
                  Batch processing
                </span>
                <span className="flex items-center gap-1">
                  <Check size={14} />
                  100% private
                </span>
                <span className="flex items-center gap-1">
                  <Maximize2 size={14} />
                  Up to 100MB
                </span>
              </div>
            </div>

            {images.length === 0 && (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-1 flex items-center gap-2">
                    <ChevronRight size={16} className="text-primary-500" />
                    Quick Start
                  </h4>
                  <p className="text-sm text-gray-600">Upload images to resize, crop, or convert formats</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-1 flex items-center gap-2">
                    <ChevronRight size={16} className="text-primary-500" />
                    Batch Processing
                  </h4>
                  <p className="text-sm text-gray-600">Process multiple images at once to save time</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-gray-900 mb-1 flex items-center gap-2">
                    <ChevronRight size={16} className="text-primary-500" />
                    Privacy First
                  </h4>
                  <p className="text-sm text-gray-600">All processing happens in your browser</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Circle Crop Tab */}
        {activeTab === 'circle' && (
          <div>
            {images.length === 0 ? (
              <EmptyState tab="circle" />
            ) : (
              <div>
                <ImageGallery />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Circle Cropper */}
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-sm font-medium text-gray-700">Circle/Ellipse Selection</label>
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={circleLock}
                            onChange={(e) => setCircleLock(e.target.checked)}
                          />
                          Lock to circle (1:1)
                        </label>
                      </div>
                      {selectedImage && (
                        <div className="bg-gray-50 rounded-lg p-4">
                          <ReactCrop
                            className="circle-crop"
                            crop={circleCrop}
                            onChange={(c) => setCircleCrop(c)}
                            onComplete={(c) => setCircleCompletedCrop(c)}
                            aspect={circleLock ? 1 : undefined}
                          >
                            <img
                              ref={circleImgRef}
                              src={images.find(img => img.id === selectedImage)?.originalUrl}
                              alt="Circle crop"
                              className="max-w-full"
                              style={{ maxHeight: '500px' }}
                            />
                          </ReactCrop>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <button
                        onClick={async () => {
                          if (!circleCompletedCrop || !circleImgRef.current || !selectedImage) return
                          const img = circleImgRef.current
                          const scaleX = img.naturalWidth / img.width
                          const scaleY = img.naturalHeight / img.height
                          const targetW = circleLock
                            ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
                            : Math.max(1, Math.round(circleCompletedCrop.width * scaleX))
                          const targetH = circleLock
                            ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
                            : Math.max(1, Math.round(circleCompletedCrop.height * scaleY))
                          const canvas = document.createElement('canvas')
                          canvas.width = targetW
                          canvas.height = targetH
                          const ctx = canvas.getContext('2d')!
                          ctx.clearRect(0, 0, targetW, targetH)
                          ctx.save()
                          ctx.beginPath()
                          const rD = Math.min(targetW, targetH) / 2
                          ctx.moveTo(rD, 0)
                          ctx.lineTo(targetW - rD, 0)
                          ctx.arc(targetW - rD, rD, rD, -Math.PI / 2, 0)
                          ctx.lineTo(targetW, targetH - rD)
                          ctx.arc(targetW - rD, targetH - rD, rD, 0, Math.PI / 2)
                          ctx.lineTo(rD, targetH)
                          ctx.arc(rD, targetH - rD, rD, Math.PI / 2, Math.PI)
                          ctx.lineTo(0, rD)
                          ctx.arc(rD, rD, rD, Math.PI, 1.5 * Math.PI)
                          ctx.closePath()
                          ctx.clip()
                          ctx.imageSmoothingEnabled = true
                          ;(ctx as any).imageSmoothingQuality = 'high'
                          const sx = (circleCompletedCrop.x * scaleX)
                          const sy = (circleCompletedCrop.y * scaleY)
                          const sW = circleLock
                            ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
                            : Math.max(1, circleCompletedCrop.width * scaleX)
                          const sH = circleLock
                            ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
                            : Math.max(1, circleCompletedCrop.height * scaleY)
                          ctx.drawImage(img, sx, sy, sW, sH, 0, 0, targetW, targetH)
                          ctx.restore()
                          canvas.toBlob((blob) => {
                            if (!blob) return
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = `circle_${images.find(i => i.id === selectedImage)!.name.replace(/\.[^.]+$/, '')}.png`
                            a.click()
                            URL.revokeObjectURL(url)
                          }, 'image/png')
                        }}
                        className="bg-green-600 text-white px-5 py-3 rounded-xl font-semibold hover:bg-green-700 transition shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                        disabled={!circleCompletedCrop}
                      >
                        <Download size={18} />
                        Download Crop
                      </button>
                      {/* Apply & Save (adds to ZIP without replacing original) */}
                      <button
                        onClick={async () => {
                          if (!circleCompletedCrop || !circleImgRef.current || !selectedImage) return
                          const img = circleImgRef.current
                          const scaleX = img.naturalWidth / img.width
                          const scaleY = img.naturalHeight / img.height
                          const targetW = circleLock
                            ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
                            : Math.max(1, Math.round(circleCompletedCrop.width * scaleX))
                          const targetH = circleLock
                            ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
                            : Math.max(1, Math.round(circleCompletedCrop.height * scaleY))
                          const canvas = document.createElement('canvas')
                          canvas.width = targetW
                          canvas.height = targetH
                          const ctx = canvas.getContext('2d')!
                          ctx.clearRect(0, 0, targetW, targetH)
                          ctx.save()
                          ctx.beginPath()
                          const rS = Math.min(targetW, targetH) / 2
                          ctx.moveTo(rS, 0)
                          ctx.lineTo(targetW - rS, 0)
                          ctx.arc(targetW - rS, rS, rS, -Math.PI / 2, 0)
                          ctx.lineTo(targetW, targetH - rS)
                          ctx.arc(targetW - rS, targetH - rS, rS, 0, Math.PI / 2)
                          ctx.lineTo(rS, targetH)
                          ctx.arc(rS, targetH - rS, rS, Math.PI / 2, Math.PI)
                          ctx.lineTo(0, rS)
                          ctx.arc(rS, rS, rS, Math.PI, 1.5 * Math.PI)
                          ctx.closePath()
                          ctx.clip()
                          ctx.imageSmoothingEnabled = true
                          ;(ctx as any).imageSmoothingQuality = 'high'
                          const sx = (circleCompletedCrop.x * scaleX)
                          const sy = (circleCompletedCrop.y * scaleY)
                          const sW = circleLock
                            ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
                            : Math.max(1, circleCompletedCrop.width * scaleX)
                          const sH = circleLock
                            ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
                            : Math.max(1, circleCompletedCrop.height * scaleY)
                          ctx.drawImage(img, sx, sy, sW, sH, 0, 0, targetW, targetH)
                          ctx.restore()
                          canvas.toBlob((blob) => {
                            if (!blob) return
                            const url = URL.createObjectURL(blob)
                            setImages(prev => prev.map(i => i.id === selectedImage ? {
                              ...i,
                              processedUrl: url,
                              newWidth: targetW,
                              newHeight: targetH,
                              newSize: blob.size,
                            } : i))
                          }, 'image/png')
                        }}
                        className="bg-blue-600 text-white px-5 py-3 rounded-xl font-semibold hover:bg-blue-700 transition shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                        disabled={!circleCompletedCrop}
                      >
                        <Check size={18} />
                        Apply & Save
                      </button>
                      <button
                        onClick={async () => {
                          if (!circleCompletedCrop || !circleImgRef.current || !selectedImage) return
                          const img = circleImgRef.current
                          const scaleX = img.naturalWidth / img.width
                          const scaleY = img.naturalHeight / img.height
                          const targetW = circleLock
                            ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
                            : Math.max(1, Math.round(circleCompletedCrop.width * scaleX))
                          const targetH = circleLock
                            ? Math.round(Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY))
                            : Math.max(1, Math.round(circleCompletedCrop.height * scaleY))
                          const canvas = document.createElement('canvas')
                          canvas.width = targetW
                          canvas.height = targetH
                          const ctx = canvas.getContext('2d')!
                          ctx.clearRect(0, 0, targetW, targetH)
                          ctx.save()
                          ctx.beginPath()
                          if (circleLock) {
                            ctx.arc(targetW/2, targetH/2, Math.min(targetW, targetH)/2, 0, Math.PI * 2)
                          } else {
                            ctx.ellipse(targetW/2, targetH/2, targetW/2, targetH/2, 0, 0, Math.PI * 2)
                          }
                          ctx.closePath()
                          ctx.clip()
                          ctx.imageSmoothingEnabled = true
                          ;(ctx as any).imageSmoothingQuality = 'high'
                          const sx = (circleCompletedCrop.x * scaleX)
                          const sy = (circleCompletedCrop.y * scaleY)
                          const sW = circleLock
                            ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
                            : Math.max(1, circleCompletedCrop.width * scaleX)
                          const sH = circleLock
                            ? Math.min(circleCompletedCrop.width * scaleX, circleCompletedCrop.height * scaleY)
                            : Math.max(1, circleCompletedCrop.height * scaleY)
                          ctx.drawImage(img, sx, sy, sW, sH, 0, 0, targetW, targetH)
                          ctx.restore()
                          canvas.toBlob((blob) => {
                            if (!blob) return
                            const file = new File([blob], `circle_${images.find(i => i.id === selectedImage)!.name.replace(/\.[^.]+$/, '')}.png`, { type: 'image/png' })
                            const reader = new FileReader()
                            reader.onloadend = () => {
                              const url = reader.result as string
                              setImages(prev => prev.map(i => i.id === selectedImage ? {
                                ...i,
                                originalUrl: url,
                                originalFile: file,
                                width: targetW,
                                height: targetH,
                                size: blob.size,
                                processedUrl: undefined,
                                previewUrl: undefined,
                                newWidth: undefined,
                                newHeight: undefined,
                                newSize: undefined,
                              } : i))
                              setActiveTab('resize')
                            }
                            reader.readAsDataURL(blob)
                          }, 'image/png')
                        }}
                        className="bg-purple-600 text-white px-5 py-3 rounded-xl font-semibold hover:bg-purple-700 transition shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                        disabled={!circleCompletedCrop}
                      >
                        <Circle size={18} />
                        Apply as Global Shape
                      </button>
                    </div>
                  </div>

                  {/* Circle/Ellipse Preview */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-medium text-gray-700 mb-3">Preview</h3>
                    <div className="flex items-center justify-center">
                      <div className="checkerboard rounded-md p-2">
                        {circlePreviewUrl ? (
                          <img src={circlePreviewUrl} alt="Crop preview" className="max-w-full h-auto" />
                        ) : (
                          <div className="w-40 h-28 sm:w-56 sm:h-40 flex items-center justify-center text-gray-400 text-sm">Select area</div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-3 text-center">Output will be a transparent PNG (circle or ellipse based on selection).</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Resize Tab */}
        {activeTab === 'resize' && (
          <div>
            {images.length === 0 ? (
              <EmptyState tab="resize" />
            ) : (
              <div>
                <ImageGallery />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Resize Settings */}
                  <div className="space-y-4">
                    {/* Resize Mode */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Resize Mode</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setResizeMode('dimensions')}
                          className={`py-2 px-4 rounded-lg font-medium transition ${
                            resizeMode === 'dimensions' 
                              ? 'bg-primary-100 text-primary-700' 
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          By Dimensions
                        </button>
                        <button
                          onClick={() => setResizeMode('percentage')}
                          className={`py-2 px-4 rounded-lg font-medium transition ${
                            resizeMode === 'percentage' 
                              ? 'bg-primary-100 text-primary-700' 
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          By Percentage
                        </button>
                      </div>
                    </div>

                    {/* Dimension Inputs */}
                    {resizeMode === 'dimensions' ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Width (px)</label>
                            <input
                              type="number"
                              value={width}
                              onChange={(e) => {
                                const newWidth = e.target.value
                                setWidth(newWidth)
                                
                                // Update height if maintaining aspect ratio
                                if (maintainRatio && newWidth && selectedImage) {
                                  const img = images.find(i => i.id === selectedImage)
                                  if (img) {
                                    const ratio = img.height / img.width
                                    const calculatedHeight = Math.round(parseInt(newWidth) * ratio)
                                    setHeight(calculatedHeight.toString())
                                  }
                                }
                              }}
                              placeholder={images.find(i => i.id === selectedImage)?.width.toString()}
                              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Height (px)</label>
                            <input
                              type="number"
                              value={height}
                              onChange={(e) => {
                                const newHeight = e.target.value
                                setHeight(newHeight)
                                
                                // Update width if maintaining aspect ratio
                                if (maintainRatio && newHeight && selectedImage) {
                                  const img = images.find(i => i.id === selectedImage)
                                  if (img) {
                                    const ratio = img.width / img.height
                                    const calculatedWidth = Math.round(parseInt(newHeight) * ratio)
                                    setWidth(calculatedWidth.toString())
                                  }
                                }
                              }}
                              placeholder={images.find(i => i.id === selectedImage)?.height.toString()}
                              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            />
                          </div>
                        </div>
                        <label className="flex items-center">
                          <input
                            type="checkbox"
                            checked={maintainRatio}
                            onChange={(e) => setMaintainRatio(e.target.checked)}
                            className="mr-2"
                          />
                          Maintain aspect ratio
                        </label>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Scale (%)</label>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="10"
                            max="200"
                            value={percentage}
                            onChange={(e) => setPercentage(e.target.value)}
                            className="flex-1"
                          />
                          <input
                            type="number"
                            value={percentage}
                            onChange={(e) => setPercentage(e.target.value)}
                            min="10"
                            max="500"
                            className="w-20 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                          />
                          <span className="text-gray-500">%</span>
                        </div>
                      </div>
                    )}

                    {/* Quick Presets */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Quick Presets</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: 'HD', w: 1920, h: 1080 },
                          { label: 'Instagram', w: 1080, h: 1080 },
                          { label: 'Facebook', w: 1200, h: 630 },
                          { label: 'Twitter', w: 1500, h: 500 },
                        ].map(preset => (
                          <button
                            key={preset.label}
                            onClick={() => {
                              setResizeMode('dimensions')
                              setWidth(preset.w.toString())
                              setHeight(preset.h.toString())
                              setMaintainRatio(false)
                            }}
                            className="px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Format & Quality */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Format</label>
                        <select
                          value={outputFormat}
                          onChange={(e) => setOutputFormat(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                        >
                          <option value="original">Original</option>
                          <option value="jpeg">JPEG</option>
                          <option value="png">PNG</option>
                          <option value="webp">WebP</option>
                        </select>
                      </div>
                      <div>
                        {(() => {
                          const current = images.find(i => i.id === selectedImage)
                          const isPngOriginal = outputFormat === 'original' && current?.originalFile.type === 'image/png'
                          const supportsQuality = outputFormat === 'jpeg' || outputFormat === 'webp' || (!isPngOriginal && outputFormat === 'original')
                          return (
                            <>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                Quality: {supportsQuality ? `${quality}%` : 'N/A for PNG'}
                              </label>
                              <input
                                type="range"
                                min="10"
                                max="100"
                                value={quality}
                                onChange={(e) => setQuality(parseInt(e.target.value))}
                                className={`w-full ${!supportsQuality ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={!supportsQuality}
                              />
                              {!supportsQuality && (
                                <p className="text-xs text-gray-500 mt-1">PNG is lossless; quality setting does not apply.</p>
                              )}
                            </>
                          )
                        })()}
                      </div>
                    </div>

                    {/* Process Button */}
                    <button
                      onClick={async () => {
                        setProcessing(true)
                        const processed = await Promise.all(images.map(async (img) => {
                          const canvas = document.createElement('canvas')
                          const ctx = canvas.getContext('2d')!
                          const image = new Image()
                          
                          return new Promise<ProcessedImage>((resolve) => {
                            image.onload = () => {
                              let newWidth: number, newHeight: number
                              
                              if (resizeMode === 'percentage') {
                                const scale = parseInt(percentage) / 100
                                newWidth = Math.round(image.width * scale)
                                newHeight = Math.round(image.height * scale)
                              } else {
                                if (maintainRatio) {
                                  const ratio = image.width / image.height
                                  if (width && !height) {
                                    newWidth = parseInt(width)
                                    newHeight = Math.round(newWidth / ratio)
                                  } else if (!width && height) {
                                    newHeight = parseInt(height)
                                    newWidth = Math.round(newHeight * ratio)
                                  } else {
                                    newWidth = parseInt(width) || image.width
                                    newHeight = parseInt(height) || image.height
                                  }
                                } else {
                                  newWidth = parseInt(width) || image.width
                                  newHeight = parseInt(height) || image.height
                                }
                              }
                              
                              canvas.width = newWidth
                              canvas.height = newHeight
                              ctx.imageSmoothingEnabled = true
                              ctx.imageSmoothingQuality = 'high'
                              ctx.drawImage(image, 0, 0, newWidth, newHeight)
                              
                              canvas.toBlob((blob) => {
                                if (blob) {
                                  resolve({
                                    ...img,
                                    processedUrl: URL.createObjectURL(blob),
                                    newWidth,
                                    newHeight,
                                    newSize: blob.size
                                  })
                                }
                              }, outputFormat === 'original' ? img.originalFile.type : `image/${outputFormat}`, quality / 100)
                            }
                            image.src = img.originalUrl
                          })
                        }))
                        
                        setImages(processed)
                        setProcessing(false)
                      }}
                      disabled={processing}
                      className="w-full btn-primary flex items-center justify-center"
                    >
                      {processing ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Check className="mr-2" size={20} />
                          Apply to All Images
                        </>
                      )}
                    </button>
                  </div>

                  {/* Live Preview Panel */}
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-medium text-gray-700">Preview</h3>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setShowOriginal(!showOriginal)}
                          className="text-sm px-3 py-1 bg-white rounded-md shadow-sm hover:shadow-md transition"
                        >
                          {showOriginal ? 'Show Resized' : 'Show Original'}
                        </button>
                      </div>
                    </div>

                    {selectedImage && (() => {
                      const img = images.find(i => i.id === selectedImage)
                      if (!img) return null
                      const displayUrl = img.previewUrl || img.processedUrl || img.originalUrl
                      const hasChanges = img.previewUrl || img.processedUrl
                      
                      return (
                        <>
                          <div className="bg-white rounded-lg p-2 mb-3 relative group">
                            <img
                              src={showOriginal ? img.originalUrl : displayUrl}
                              alt="Preview"
                              className="w-full h-auto max-h-96 object-contain"
                            />
                            
                            {/* Single Image Download Button - Shows when preview is available */}
                            {hasChanges && !showOriginal && (
                              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={async () => {
                                    // Generate a fresh processed image with current settings
                                    const canvas = document.createElement('canvas')
                                    const ctx = canvas.getContext('2d')!
                                    const image = new Image()
                                    
                                    image.onload = () => {
                                      let newWidth: number, newHeight: number
                                      
                                      if (resizeMode === 'percentage') {
                                        const scale = parseInt(percentage) / 100
                                        newWidth = Math.round(image.width * scale)
                                        newHeight = Math.round(image.height * scale)
                                      } else {
                                        if (maintainRatio) {
                                          const ratio = image.width / image.height
                                          if (width && !height) {
                                            newWidth = parseInt(width)
                                            newHeight = Math.round(newWidth / ratio)
                                          } else if (!width && height) {
                                            newHeight = parseInt(height)
                                            newWidth = Math.round(newHeight * ratio)
                                          } else if (width && height) {
                                            newWidth = parseInt(width)
                                            newHeight = Math.round(newWidth / ratio)
                                          } else {
                                            newWidth = image.width
                                            newHeight = image.height
                                          }
                                        } else {
                                          newWidth = parseInt(width) || image.width
                                          newHeight = parseInt(height) || image.height
                                        }
                                      }
                                      
                                      canvas.width = newWidth
                                      canvas.height = newHeight
                                      ctx.imageSmoothingEnabled = true
                                      ctx.imageSmoothingQuality = 'high'
                                      ctx.drawImage(image, 0, 0, newWidth, newHeight)
                                      
                                      canvas.toBlob((blob) => {
                                        if (blob) {
                                          const url = URL.createObjectURL(blob)
                                          const link = document.createElement('a')
                                          link.download = `resized_${img.name}`
                                          link.href = url
                                          link.click()
                                          URL.revokeObjectURL(url)
                                        }
                                      }, outputFormat === 'original' ? img.originalFile.type : `image/${outputFormat}`, quality / 100)
                                    }
                                    
                                    image.src = img.originalUrl
                                  }}
                                  className="bg-primary-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-primary-700 transition flex items-center gap-1 shadow-lg"
                                >
                                  <Download size={16} />
                                  Download This
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Image Info */}
                          <div className="bg-white rounded-lg p-3 text-sm">
                            <div className="grid grid-cols-2 gap-2 text-gray-600">
                              <div>
                                <span className="font-medium">Dimensions:</span>
                                <div className="text-xs">
                                  Original: {img.width} × {img.height}
                                </div>
                                <div className="text-xs text-primary-600">
                                  New: {img.newWidth || parseInt(width) || img.width} × {img.newHeight || parseInt(height) || img.height}
                                </div>
                              </div>
                              <div>
                                <span className="font-medium">File Size:</span>
                                <div className="text-xs">
                                  Original: {formatFileSize(img.size)}
                                </div>
                                {(img.previewUrl || img.processedUrl) && img.newSize ? (
                                  <div className="text-xs text-primary-600">
                                    New: ~{formatFileSize(img.newSize)}
                                  </div>
                                ) : (
                                  <div className="text-xs text-gray-400">
                                    New: Calculating...
                                  </div>
                                )}
                              </div>
                              <div className="col-span-2">
                                <span className="font-medium">Format:</span> {outputFormat === 'original' ? img.originalFile.type.split('/')[1].toUpperCase() : outputFormat.toUpperCase()}
                                {outputFormat !== 'original' && (
                                  <span className="text-xs text-primary-600 ml-1">(converted)</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Quick Download for Single Image */}
                          {hasChanges && (
                            <div className="mt-3">
                              <button
                                onClick={async () => {
                                  // Same download logic as above but as a separate button
                                  const canvas = document.createElement('canvas')
                                  const ctx = canvas.getContext('2d')!
                                  const image = new Image()
                                  
                                  image.onload = () => {
                                    let newWidth: number, newHeight: number
                                    
                                    if (resizeMode === 'percentage') {
                                      const scale = parseInt(percentage) / 100
                                      newWidth = Math.round(image.width * scale)
                                      newHeight = Math.round(image.height * scale)
                                    } else {
                                      if (maintainRatio) {
                                        const ratio = image.width / image.height
                                        if (width && !height) {
                                          newWidth = parseInt(width)
                                          newHeight = Math.round(newWidth / ratio)
                                        } else if (!width && height) {
                                          newHeight = parseInt(height)
                                          newWidth = Math.round(newHeight * ratio)
                                        } else if (width && height) {
                                          newWidth = parseInt(width)
                                          newHeight = Math.round(newWidth / ratio)
                                        } else {
                                          newWidth = image.width
                                          newHeight = image.height
                                        }
                                      } else {
                                        newWidth = parseInt(width) || image.width
                                        newHeight = parseInt(height) || image.height
                                      }
                                    }
                                    
                                    canvas.width = newWidth
                                    canvas.height = newHeight
                                    ctx.imageSmoothingEnabled = true
                                    ctx.imageSmoothingQuality = 'high'
                                    ctx.drawImage(image, 0, 0, newWidth, newHeight)
                                    
                                    canvas.toBlob((blob) => {
                                      if (blob) {
                                        const url = URL.createObjectURL(blob)
                                        const link = document.createElement('a')
                                        link.download = `resized_${img.name}`
                                        link.href = url
                                        link.click()
                                        URL.revokeObjectURL(url)
                                      }
                                    }, outputFormat === 'original' ? img.originalFile.type : `image/${outputFormat}`, quality / 100)
                                  }
                                  
                                  image.src = img.originalUrl
                                }}
                                className="w-full bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                              >
                                <Download size={18} />
                                Download Current Preview
                              </button>
                            </div>
                          )}
                        </>
                      )
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Crop Tab */}
        {activeTab === 'crop' && (
          <div>
            {images.length === 0 ? (
              <EmptyState tab="crop" />
            ) : (
              <div>
                <ImageGallery />
                <div className="space-y-4">
                  {/* Aspect Ratio Buttons */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Aspect Ratio</label>
                    <div className="flex gap-2 flex-wrap">
                      {ASPECT_RATIOS.map((ratio) => {
                        const Icon = ratio.icon
                        return (
                          <button
                            key={ratio.name}
                            onClick={() => {
                              setAspectRatio(ratio.value)
                              if (ratio.value && imgRef.current) {
                                const { width, height } = imgRef.current
                                const newCrop = centerCrop(
                                  makeAspectCrop(
                                    {
                                      unit: '%',
                                      width: 50,
                                    },
                                    ratio.value,
                                    width,
                                    height
                                  ),
                                  width,
                                  height
                                )
                                setCrop(newCrop)
                              }
                            }}
                            className={`flex items-center gap-1 px-3 py-2 rounded-lg transition ${
                              aspectRatio === ratio.value
                                ? 'bg-primary-100 text-primary-700 border border-primary-300'
                                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
                            }`}
                          >
                            <Icon size={16} />
                            <span className="text-sm font-medium">{ratio.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Crop Area */}
                  {selectedImage && (
                    <>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <ReactCrop
                          crop={crop}
                          onChange={(c) => setCrop(c)}
                          onComplete={(c) => setCompletedCrop(c)}
                          aspect={aspectRatio}
                        >
                          <img
                            ref={imgRef}
                            src={images.find(img => img.id === selectedImage)?.originalUrl}
                            alt="Crop preview"
                            className="max-w-full"
                            style={{ maxHeight: '500px' }}
                          />
                        </ReactCrop>
                      </div>

                      {/* Crop Actions */}
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          {/* Apply Crop Button */}
                          <button
                            onClick={async () => {
                              if (!completedCrop || !imgRef.current || !selectedImage) return
                              
                              setProcessing(true)
                              const image = images.find(img => img.id === selectedImage)
                              if (!image) return

                              const canvas = document.createElement('canvas')
                              const ctx = canvas.getContext('2d')!
                              const img = imgRef.current

                              const scaleX = img.naturalWidth / img.width
                              const scaleY = img.naturalHeight / img.height

                              canvas.width = completedCrop.width * scaleX
                              canvas.height = completedCrop.height * scaleY

                              ctx.imageSmoothingEnabled = true
                              ctx.imageSmoothingQuality = 'high'
                              ctx.drawImage(
                                img,
                                completedCrop.x * scaleX,
                                completedCrop.y * scaleY,
                                completedCrop.width * scaleX,
                                completedCrop.height * scaleY,
                                0,
                                0,
                                canvas.width,
                                canvas.height
                              )

                              canvas.toBlob((blob) => {
                                if (blob) {
                                  const processedUrl = URL.createObjectURL(blob)
                                  setImages(prev => prev.map(img => 
                                    img.id === selectedImage 
                                      ? { ...img, processedUrl, newWidth: canvas.width, newHeight: canvas.height, newSize: blob.size }
                                      : img
                                  ))
                                }
                                setProcessing(false)
                              }, `image/${outputFormat === 'original' ? 'png' : outputFormat}`, quality / 100)
                            }}
                            disabled={processing || !completedCrop}
                            className="btn-primary flex items-center justify-center"
                          >
                            {processing ? (
                              <>
                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                                Processing...
                              </>
                            ) : (
                              <>
                                <Check className="mr-2" size={20} />
                                Apply & Save
                              </>
                            )}
                          </button>

                          {/* Download Crop Preview Button */}
                          <button
                            onClick={async () => {
                              if (!completedCrop || !imgRef.current || !selectedImage) return
                              
                              const image = images.find(img => img.id === selectedImage)
                              if (!image) return

                              const canvas = document.createElement('canvas')
                              const ctx = canvas.getContext('2d')!
                              const img = imgRef.current

                              const scaleX = img.naturalWidth / img.width
                              const scaleY = img.naturalHeight / img.height

                              canvas.width = completedCrop.width * scaleX
                              canvas.height = completedCrop.height * scaleY

                              ctx.imageSmoothingEnabled = true
                              ctx.imageSmoothingQuality = 'high'
                              ctx.drawImage(
                                img,
                                completedCrop.x * scaleX,
                                completedCrop.y * scaleY,
                                completedCrop.width * scaleX,
                                completedCrop.height * scaleY,
                                0,
                                0,
                                canvas.width,
                                canvas.height
                              )

                              canvas.toBlob((blob) => {
                                if (blob) {
                                  const url = URL.createObjectURL(blob)
                                  const link = document.createElement('a')
                                  link.download = `cropped_${image.name}`
                                  link.href = url
                                  link.click()
                                  URL.revokeObjectURL(url)
                                }
                              }, `image/${outputFormat === 'original' ? 'png' : outputFormat}`, quality / 100)
                            }}
                            disabled={!completedCrop}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                          >
                            <Download size={20} />
                            Download Crop
                          </button>
                        </div>

                        {/* Global Crop Button */}
                        <button
                          onClick={async () => {
                            if (!completedCrop || !imgRef.current || !selectedImage) return
                            
                            setProcessing(true)
                            const image = images.find(img => img.id === selectedImage)
                            if (!image) return

                            const canvas = document.createElement('canvas')
                            const ctx = canvas.getContext('2d')!
                            const img = imgRef.current

                            const scaleX = img.naturalWidth / img.width
                            const scaleY = img.naturalHeight / img.height

                            canvas.width = completedCrop.width * scaleX
                            canvas.height = completedCrop.height * scaleY

                            ctx.imageSmoothingEnabled = true
                            ctx.imageSmoothingQuality = 'high'
                            ctx.drawImage(
                              img,
                              completedCrop.x * scaleX,
                              completedCrop.y * scaleY,
                              completedCrop.width * scaleX,
                              completedCrop.height * scaleY,
                              0,
                              0,
                              canvas.width,
                              canvas.height
                            )

                            canvas.toBlob((blob) => {
                              if (blob) {
                                // Create a new data URL from the blob
                                const reader = new FileReader()
                                reader.onloadend = () => {
                                  const newOriginalUrl = reader.result as string
                                  
                                  // Create a new File object for the cropped image
                                  const newFile = new File([blob], `cropped_${image.name}`, {
                                    type: blob.type
                                  })
                                  
                                  setImages(prev => prev.map(img => 
                                    img.id === selectedImage 
                                      ? { 
                                          ...img, 
                                          originalUrl: newOriginalUrl,
                                          originalFile: newFile,
                                          width: canvas.width,
                                          height: canvas.height,
                                          size: blob.size,
                                          processedUrl: undefined,
                                          previewUrl: undefined,
                                          newWidth: undefined,
                                          newHeight: undefined,
                                          newSize: undefined
                                        }
                                      : img
                                  ))
                                  
                                  // Reset crop
                                  setCrop(undefined)
                                  setCompletedCrop(undefined)
                                  
                                  // Optional: Switch to resize tab to show the change
                                  setActiveTab('resize')
                                }
                                reader.readAsDataURL(blob)
                              }
                              setProcessing(false)
                            }, `image/${outputFormat === 'original' ? 'png' : outputFormat}`, quality / 100)
                          }}
                          disabled={processing || !completedCrop}
                          className="w-full bg-purple-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-purple-700 transition flex items-center justify-center gap-2"
                        >
                          {processing ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <CropIcon className="mr-2" size={20} />
                              Apply as Global Crop (Makes this the new original)
                            </>
                          )}
                        </button>

                        <p className="text-xs text-gray-500 text-center">
                          Global crop will replace the original image with the cropped version for all operations
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Download Section - Show when images are processed */}
        {images.some(img => img.processedUrl) && (
          <div className="mt-6 pt-6 border-t">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={async () => {
                  if (images.length === 1 && images[0].processedUrl) {
                    // Single image download
                    const link = document.createElement('a')
                    link.download = `processed_${images[0].name}`
                    link.href = images[0].processedUrl
                    link.click()
                  } else {
                    // Multiple images - create ZIP
                    const zip = new JSZip()
                    
                    await Promise.all(images.map(async (img) => {
                      if (img.processedUrl) {
                        const response = await fetch(img.processedUrl)
                        const blob = await response.blob()
                        zip.file(`processed_${img.name}`, blob)
                      }
                    }))
                    
                    const content = await zip.generateAsync({ type: 'blob' })
                    const link = document.createElement('a')
                    link.download = `resized_images_${Date.now()}.zip`
                    link.href = URL.createObjectURL(content)
                    link.click()
                  }
                }}
                className="flex-1 btn-primary flex items-center justify-center"
              >
                <Download className="mr-2" size={20} />
                Download {images.length > 1 ? 'All (ZIP)' : 'Image'}
              </button>
              <button
                onClick={() => {
                  setImages(images.map(img => ({ ...img, processedUrl: undefined, previewUrl: undefined, newWidth: undefined, newHeight: undefined, newSize: undefined })))
                }}
                className="flex-1 btn-secondary flex items-center justify-center"
              >
                <X className="mr-2" size={20} />
                Reset Processing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
