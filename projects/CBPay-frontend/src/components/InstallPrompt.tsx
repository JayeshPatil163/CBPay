import { useState, useEffect } from 'react'
import { Download, X, Share } from 'lucide-react'

// Extend Window to include the beforeinstallprompt event
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent
  }
}

const INSTALLED_KEY = 'cbpay-installed'

/**
 * Detect if user is on iOS Safari
 */
function isIOS(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !('MSStream' in window)
}

/**
 * Detect if app is already running in standalone mode (installed PWA)
 */
function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  )
}

const InstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showBanner, setShowBanner] = useState(false)
  const [showIOSGuide, setShowIOSGuide] = useState(false)
  const [installing, setInstalling] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)

  useEffect(() => {
    const markInstalled = () => {
      localStorage.setItem(INSTALLED_KEY, 'true')
      setIsInstalled(true)
      setShowBanner(false)
      setShowIOSGuide(false)
      setShowInstructions(false)
      setDeferredPrompt(null)
    }

    if (isStandalone()) {
      markInstalled()
      return
    }

    if (localStorage.getItem(INSTALLED_KEY)) {
      setIsInstalled(true)
      return
    }

    const handleBeforeInstallPrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault()
      setDeferredPrompt(event)
      setShowBanner(true)
    }

    const mediaQuery = window.matchMedia('(display-mode: standalone)')
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        markInstalled()
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', markInstalled)

    let timer: number | undefined

    if (isIOS()) {
      timer = window.setTimeout(() => setShowIOSGuide(true), 2000)
    } else {
      // Keep a visible install CTA even if the browser doesn't fire beforeinstallprompt.
      timer = window.setTimeout(() => setShowBanner(true), 2000)
    }

    mediaQuery.addEventListener?.('change', handleDisplayModeChange)

    return () => {
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', markInstalled)
      mediaQuery.removeEventListener?.('change', handleDisplayModeChange)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) {
      setShowInstructions(true)
      return
    }

    setInstalling(true)

    try {
      await deferredPrompt.prompt()

      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        localStorage.setItem(INSTALLED_KEY, 'true')
        setIsInstalled(true)
        setShowBanner(false)
      }
    } finally {
      setDeferredPrompt(null)
      setInstalling(false)
    }
  }

  const handleDismiss = () => {
    setShowBanner(false)
    setShowIOSGuide(false)
    setShowInstructions(false)
  }

  if (isInstalled) {
    return null
  }

  const shouldShowInstallFab = !showInstructions && (showBanner || showIOSGuide)

  if (shouldShowInstallFab) {
    return (
      <div className="install-fab" id="install-fab">
        <button
          type="button"
          onClick={() => void handleInstall()}
          disabled={installing}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'transparent',
            border: 0,
            color: 'inherit',
            padding: 0,
            cursor: installing ? 'default' : 'pointer',
          }}
        >
          {installing ? <div className="spinner spinner-small" /> : <Download size={20} />}
          <span>Install App</span>
        </button>

        <button
          type="button"
          className="install-fab-close"
          onClick={handleDismiss}
          aria-label="Dismiss"
        >
          <X size={14} />
        </button>
      </div>
    )
  }

  if (showInstructions && !isIOS()) {
    return (
      <div className="install-banner" id="install-banner-generic">
        <div className="install-banner-content">
          <div className="install-banner-icon">
            <img src="/icon-192.svg" alt="CBPay" width={44} height={44} />
          </div>
          <div className="install-banner-text">
            <div className="install-banner-title">Install CBPay</div>
            <div className="install-banner-desc">
              Tap your browser menu (⋮) and select <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.
            </div>
          </div>
          <button
            type="button"
            className="install-banner-close"
            onClick={() => setShowInstructions(false)}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    )
  }

  if (showInstructions && isIOS()) {
    return (
      <div className="install-banner" id="install-banner-ios">
        <div className="install-banner-content">
          <div className="install-banner-icon">
            <img src="/icon-192.svg" alt="CBPay" width={44} height={44} />
          </div>
          <div className="install-banner-text">
            <div className="install-banner-title">Install CBPay</div>
            <div className="install-banner-desc">
              Tap <Share size={14} style={{ verticalAlign: 'middle', margin: '0 2px' }} /> then <strong>"Add to Home Screen"</strong>
            </div>
          </div>
          <button
            type="button"
            className="install-banner-close"
            onClick={() => setShowInstructions(false)}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    )
  }

  return null
}

export default InstallPrompt
