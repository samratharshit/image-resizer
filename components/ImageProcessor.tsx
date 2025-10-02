import { useState, useCallback, useRef, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { 
  Download, Trash2, Upload, Crop as CropIcon, Maximize, 
  Image as ImageIcon, Settings, X, Eye, EyeOff, 
  ZoomIn, ZoomOut, RotateCw, Grid3x3, Check,
  Maximize2, Square, Monitor, Smartphone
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

export default function ImageProcessor() {
  const [images, setImages] = useState<ProcessedImage[]>([])
  const [activeTab, setActiveTab] = useState<'upload' | 'resize' | 'crop'>('upload')
  const [processing, setProcessing] = useState(false)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [livePreview, setLivePreview] = useState(true)
  const [showOriginal, setShowOriginal] = useState(false)
  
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
  const [rotation, setRotation] = useState(0)
  const [showGrid, setShowGrid] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)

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
      setImages(prev => [...prev, ...imgs])
      setActiveTab('resize')
      if (imgs.length > 0 && !selectedImage) {
        setSelectedImage(imgs[0].id)
      }
    })
  }, [selectedImage])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp', '.bmp']
    },
    maxSize: 50 * 1024 * 1024 // 50MB
  })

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

  const processResize = async () => {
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
  }

  const processCrop = async () => {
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
  }

  const downloadImage = (img: ProcessedImage) => {
    const link = document.createElement('a')
    link.download = `processed_${img.name}`
    link.href = img.processedUrl || img.originalUrl
    link.click()
  }

  const downloadAll = async () => {
    if (images.length === 1) {
      downloadImage(images[0])
      return
    }

    const zip = new JSZip()
    
    await Promise.all(images.map(async (img) => {
      const response = await fetch(img.processedUrl || img.originalUrl)
      const blob = await response.blob()
      zip.file(`processed_${img.name}`, blob)
    }))
    
    const content = await zip.generateAsync({ type: 'blob' })
    const link = document.createElement('a')
    link.download = `resized_images_${Date.now()}.zip`
    link.href = URL.createObjectURL(content)
    link.click()
  }

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id))
    if (selectedImage === id) setSelectedImage(null)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Tool Tabs */}
      <div className="border-b bg-gray-50 px-4 sm:px-6">
        <div className="flex gap-1 sm:gap-4 overflow-x-auto items-center">
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-3 sm:px-6 py-3 sm:py-4 font-medium text-sm sm:text-base whitespace-nowrap transition-colors border-b-2 ${
              activeTab === 'upload' 
                ? 'text-primary-600 border-primary-600' 
                : 'text-gray-500 border-transparent hover:text-gray-700'
            }`}
          >
            <Upload className="inline-block w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
            Upload
          </button>
          <button
            onClick={() => setActiveTab('resize')}
            className={`px-3 sm:px-6 py-3 sm:py-4 font-medium text-sm sm:text-base whitespace-nowrap transition-colors border-b-2 ${
              activeTab === 'resize' 
                ? 'text-primary-600 border-primary-600' 
                : 'text-gray-500 border-transparent hover:text-gray-700'
            }`}
            disabled={images.length === 0}
          >
            <Maximize className="inline-block w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
            Resize
          </button>
          <button
            onClick={() => setActiveTab('crop')}
            className={`px-3 sm:px-6 py-3 sm:py-4 font-medium text-sm sm:text-base whitespace-nowrap transition-colors border-b-2 ${
              activeTab === 'crop' 
                ? 'text-primary-600 border-primary-600' 
                : 'text-gray-500 border-transparent hover:text-gray-700'
            }`}
            disabled={images.length === 0}
          >
            <CropIcon className="inline-block w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
            Crop
          </button>
          
          {/* Live Preview Toggle for Resize Tab */}
          {activeTab === 'resize' && images.length > 0 && (
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setLivePreview(!livePreview)}
                className={`flex items-center gap-1 px-3 py-1 rounded-md text-sm transition ${
                  livePreview ? 'bg-primary-100 text-primary-700' : 'bg-gray-200 text-gray-600'
                }`}
              >
                {livePreview ? <Eye size={16} /> : <EyeOff size={16} />}
                Live Preview
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {/* Upload Tab */}
        {activeTab === 'upload' && (
          <div>
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 sm:p-12 text-center cursor-pointer transition-all ${
                isDragActive 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
              }`}
            >
              <input {...getInputProps()} />
              <ImageIcon className="mx-auto h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mb-4" />
              <h3 className="text-lg sm:text-xl font-semibold mb-2">
                Drop images here or click to upload
              </h3>
              <p className="text-sm sm:text-base text-gray-500 mb-4">
                Support: JPG, PNG, GIF, WebP, BMP (Max 50MB)
              </p>
              <button className="btn-primary text-sm sm:text-base">
                Choose Images
              </button>
            </div>

            {/* Image Preview Grid */}
            {images.length > 0 && (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {images.map(img => (
                  <div key={img.id} className="relative group">
                    <img 
                      src={img.processedUrl || img.originalUrl} 
                      alt={img.name}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                      <button
                        onClick={() => removeImage(img.id)}
                        className="text-white hover:text-red-400 transition"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                    <div className="mt-1 text-xs text-gray-600 truncate">{img.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Resize Tab with Live Preview */}
        {activeTab === 'resize' && images.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Settings Panel */}
            <div className="space-y-4">
              {/* Resize Mode */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Resize Mode</label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="dimensions"
                      checked={resizeMode === 'dimensions'}
                      onChange={(e) => setResizeMode(e.target.value as any)}
                      className="mr-2"
                    />
                    By Dimensions
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="percentage"
                      checked={resizeMode === 'percentage'}
                      onChange={(e) => setResizeMode(e.target.value as any)}
                      className="mr-2"
                    />
                    By Percentage
                  </label>
                </div>
              </div>

              {/* Dimension Inputs */}
              {resizeMode === 'dimensions' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Width (px)</label>
                    <input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      placeholder="Auto"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Height (px)</label>
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="Auto"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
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
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Scale (%)</label>
                  <input
                    type="number"
                    value={percentage}
                    onChange={(e) => setPercentage(e.target.value)}
                    min="1"
                    max="500"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
              )}

              {/* Presets */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Quick Presets</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { label: 'HD 1920×1080', w: 1920, h: 1080 },
                    { label: 'Instagram', w: 1080, h: 1080 },
                    { label: 'Facebook', w: 1200, h: 630 },
                    { label: 'Twitter', w: 1500, h: 500 },
                    { label: 'Square', w: 800, h: 800 },
                    { label: 'Thumbnail', w: 300, h: 300 }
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Output Format</label>
                  <select
                    value={outputFormat}
                    onChange={(e) => setOutputFormat(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="original">Keep Original</option>
                    <option value="jpeg">JPEG</option>
                    <option value="png">PNG</option>
                    <option value="webp">WebP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quality: {quality}%
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={quality}
                    onChange={(e) => setQuality(parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Process Button */}
              <button
                onClick={processResize}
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
                <button
                  onClick={() => setShowOriginal(!showOriginal)}
                  className="text-sm px-3 py-1 bg-white rounded-md shadow-sm hover:shadow-md transition"
                >
                  {showOriginal ? 'Show Resized' : 'Show Original'}
                </button>
              </div>

              {selectedImage && (() => {
                const img = images.find(i => i.id === selectedImage)
                if (!img) return null
                const displayUrl = img.previewUrl || img.processedUrl || img.originalUrl
                
                return (
                  <>
                    <div className="bg-white rounded-lg p-2 mb-3">
                      <img
                        src={showOriginal ? img.originalUrl : displayUrl}
                        alt="Preview"
                        className="w-full h-auto max-h-96 object-contain"
                      />
                    </div>

                    {/* Image Info */}
                    <div className="bg-white rounded-lg p-3 text-sm">
                      <div className="grid grid-cols-2 gap-2 text-gray-600">
                        <div>
                          <span className="font-medium">Original:</span> {img.width} × {img.height}
                        </div>
                        <div>
                          <span className="font-medium">New:</span> {img.newWidth || parseInt(width) || img.width} × {img.newHeight || parseInt(height) || img.height}
                        </div>
                        <div>
                          <span className="font-medium">Size:</span> {formatFileSize(img.size)}
                        </div>
                        <div>
                          <span className="font-medium">Format:</span> {outputFormat === 'original' ? img.originalFile.type.split('/')[1] : outputFormat}
                        </div>
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
        )}

        {/* Crop Tab */}
        {activeTab === 'crop' && images.length > 0 && (
          <div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Image to Crop</label>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {images.map(img => (
                  <button
                    key={img.id}
                    onClick={() => setSelectedImage(img.id)}
                    className={`p-1 border-2 rounded-lg transition ${
                      selectedImage === img.id 
                        ? 'border-primary-500' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <img 
                      src={img.originalUrl} 
                      alt={img.name}
                      className="w-full h-16 object-cover rounded"
                    />
                  </button>
                ))}
              </div>
            </div>

            {selectedImage && (
              <>
                <div className="mb-4 max-h-96 overflow-auto">
                  <ReactCrop
                    crop={crop}
                    onChange={(c) => setCrop(c)}
                    onComplete={(c) => setCompletedCrop(c)}
                    aspect={undefined}
                  >
                    <img
                      ref={imgRef}
                      src={images.find(img => img.id === selectedImage)?.originalUrl}
                      alt="Crop preview"
                      className="max-w-full"
                    />
                  </ReactCrop>
                </div>
                
                <button
                  onClick={processCrop}
                  disabled={processing || !completedCrop}
                  className="w-full btn-primary flex items-center justify-center"
                >
                  {processing ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CropIcon className="mr-2" size={20} />
                      Apply Crop
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        )}

        {/* Download Section */}
        {images.some(img => img.processedUrl) && (
          <div className="mt-6 pt-6 border-t">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={downloadAll}
                className="flex-1 btn-primary flex items-center justify-center"
              >
                <Download className="mr-2" size={20} />
                Download All{images.length > 1 ? ' (ZIP)' : ''}
              </button>
              <button
                onClick={() => {
                  setImages([])
                  setSelectedImage(null)
                  setActiveTab('upload')
                }}
                className="flex-1 btn-secondary flex items-center justify-center"
              >
                <Trash2 className="mr-2" size={20} />
                Clear All
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
