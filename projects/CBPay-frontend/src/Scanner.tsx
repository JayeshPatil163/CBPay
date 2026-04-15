import { useEffect, useRef, useCallback, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { ArrowLeft, Camera, AlertTriangle } from 'lucide-react'
import type { PaymentData } from './App'

interface ScannerProps {
  onScanComplete: (data: PaymentData) => void
  onBack: () => void
}

const Scanner = ({ onScanComplete, onBack }: ScannerProps) => {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const hasScanned = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(true)

  const stopScanner = useCallback(async () => {
    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState()
        // state 2 = SCANNING
        if (state === 2) {
          await scannerRef.current.stop()
        }
        scannerRef.current.clear()
        scannerRef.current = null
      }
    } catch (err) {
      console.warn('Scanner cleanup:', err)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const startScanner = async () => {
      // First, check if camera is available and permission is granted
      try {
        // Explicitly request camera permission first — this triggers the
        // browser's permission dialog on mobile before html5-qrcode tries
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
        // Permission granted — stop this temporary stream
        stream.getTracks().forEach((track) => track.stop())
      } catch (permErr: unknown) {
        if (!mounted) return
        console.error('Camera permission error:', permErr)

        const errMsg = permErr instanceof Error ? permErr.message : String(permErr)

        if (errMsg.includes('NotAllowedError') || errMsg.includes('Permission')) {
          setError('Camera permission denied. Please allow camera access in your browser settings and try again.')
        } else if (errMsg.includes('NotFoundError') || errMsg.includes('DevicesNotFound')) {
          setError('No camera found on this device.')
        } else if (errMsg.includes('NotReadableError')) {
          setError('Camera is in use by another app. Close other apps using the camera and try again.')
        } else if (errMsg.includes('insecure') || errMsg.includes('secure')) {
          setError('Camera requires a secure (HTTPS) connection. Please access the app via HTTPS.')
        } else {
          setError(`Camera error: ${errMsg}`)
        }
        setStarting(false)
        return
      }

      // Now start the QR scanner
      try {
        const html5QrCode = new Html5Qrcode('qr-reader', {
          verbose: false,
        })
        scannerRef.current = html5QrCode

        // Get available cameras and prefer back camera
        const cameras = await Html5Qrcode.getCameras()
        let cameraId: string | { facingMode: string } = { facingMode: 'environment' }

        if (cameras && cameras.length > 0) {
          // Try to find a back-facing camera explicitly
          const backCamera = cameras.find(
            (cam) =>
              cam.label.toLowerCase().includes('back') ||
              cam.label.toLowerCase().includes('rear') ||
              cam.label.toLowerCase().includes('environment')
          )
          if (backCamera) {
            cameraId = backCamera.id
          }
        }

        await html5QrCode.start(
          cameraId,
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            // Don't force aspect ratio — let mobile cameras use their natural ratio
          },
          (decodedText) => {
            // Prevent double-scans
            if (hasScanned.current) return
            hasScanned.current = true

            // Mock: Regardless of what QR code is scanned, use mock data
            console.log('QR scanned raw:', decodedText)
            const mockPayment: PaymentData = {
              merchant: 'Coffee Shop',
              fiatAmount: 400.0,
            }

            // Stop scanner and navigate
            stopScanner().then(() => {
              onScanComplete(mockPayment)
            })
          },
          () => {
            // QR code not found — silent (expected during scanning)
          },
        )

        if (mounted) setStarting(false)
      } catch (err) {
        console.error('Failed to start scanner:', err)
        if (mounted) {
          const errMsg = err instanceof Error ? err.message : String(err)
          setError(`Failed to start camera: ${errMsg}`)
          setStarting(false)
        }
      }
    }

    startScanner()

    return () => {
      mounted = false
      stopScanner()
    }
  }, [onScanComplete, stopScanner])

  const handleBack = async () => {
    await stopScanner()
    onBack()
  }

  const handleRetry = () => {
    setError(null)
    setStarting(true)
    hasScanned.current = false
    // Force re-mount by navigating back and back to scanner
    // Simplest approach: reload the page into scanner
    window.location.reload()
  }

  return (
    <div className="scanner-screen" id="scanner-screen">
      {/* Header */}
      <div className="scanner-header">
        <button className="scanner-back" onClick={handleBack} id="scanner-back">
          <ArrowLeft size={22} />
        </button>
        <span className="scanner-header-title">Scan QR Code</span>
      </div>

      {/* Error State */}
      {error && (
        <div className="scanner-error">
          <div className="scanner-error-icon">
            <AlertTriangle size={48} />
          </div>
          <p className="scanner-error-text">{error}</p>
          <div className="scanner-error-actions">
            <button className="btn btn-md btn-primary" onClick={handleRetry}>
              Try Again
            </button>
            <button className="btn btn-md btn-ghost" onClick={handleBack}>
              Go Back
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {starting && !error && (
        <div className="scanner-loading">
          <Camera size={48} className="scanner-loading-icon" />
          <p>Starting camera...</p>
        </div>
      )}

      {/* Scanner View */}
      {!error && (
        <div className="scanner-body">
          <div className="scanner-viewport">
            <div id="qr-reader" />
          </div>

          {/* Overlay with cutout */}
          <div className="scanner-overlay">
            <div className="scanner-cutout">
              <div className="scanner-line" />
            </div>
          </div>
        </div>
      )}

      {/* Hint */}
      {!error && !starting && (
        <div className="scanner-hint">Point at a merchant QR code</div>
      )}
    </div>
  )
}

export default Scanner
