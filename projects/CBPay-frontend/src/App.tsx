import { SupportedWallet, WalletId, WalletManager, WalletProvider } from '@txnlab/use-wallet-react'
import { SnackbarProvider } from 'notistack'
import { useState, useCallback, useEffect } from 'react'
import Home from './Home'
import Scanner from './Scanner'
import Checkout from './Checkout'
import PaymentSuccess from './PaymentSuccess'
import InstallPrompt from './components/InstallPrompt'
import { getAlgodConfigFromViteEnvironment, getKmdConfigFromViteEnvironment } from './utils/network/getAlgoClientConfigs'

// --- Payment Data Interface ---
export interface PaymentData {
  merchant: string
  fiatAmount: number
  txnId?: string
}

// --- Screen Types ---
export type ScreenName = 'home' | 'scanner' | 'checkout' | 'success'

function getSupportedWallets(): SupportedWallet[] {
  if (import.meta.env.VITE_ALGOD_NETWORK === 'localnet') {
    const kmdConfig = getKmdConfigFromViteEnvironment()

    return [
      {
        id: WalletId.KMD,
        options: {
          baseServer: kmdConfig.server,
          token: String(kmdConfig.token),
          port: String(kmdConfig.port),
        },
      },
    ]
  }

  return [
    {
      id: WalletId.PERA,
      options: {
        compactMode: true,
        shouldShowSignTxnToast: true,
      },
    },
    { id: WalletId.DEFLY },
    { id: WalletId.EXODUS },
  ]
}

const algodConfig = getAlgodConfigFromViteEnvironment()
const walletManager = new WalletManager({
  wallets: getSupportedWallets(),
  defaultNetwork: algodConfig.network,
  networks: {
    [algodConfig.network]: {
      algod: {
        baseServer: algodConfig.server,
        port: algodConfig.port,
        token: String(algodConfig.token),
      },
    },
  },
  options: {
    resetNetwork: true,
  },
})

export default function App() {
  useEffect(() => {
    void walletManager.resumeSessions().catch((error) => {
      console.error('Failed to restore wallet session:', error)
    })
  }, [])

  // --- Screen Router State ---
  const [screen, setScreen] = useState<ScreenName>('home')
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null)

  const navigate = useCallback((targetScreen: ScreenName, data?: Partial<PaymentData>) => {
    if (data) {
      setPaymentData((prev) => ({ ...prev, ...data } as PaymentData))
    }
    setScreen(targetScreen)
  }, [])

  const goHome = useCallback(() => {
    setPaymentData(null)
    setScreen('home')
  }, [])

  // --- Render Active Screen ---
  const renderScreen = () => {
    switch (screen) {
      case 'scanner':
        return (
          <Scanner
            onScanComplete={(data) => navigate('checkout', data)}
            onBack={() => setScreen('home')}
          />
        )
      case 'checkout':
        return paymentData ? (
          <Checkout
            paymentData={paymentData}
            onSuccess={(txnId) => navigate('success', { txnId })}
            onBack={() => setScreen('home')}
          />
        ) : null
      case 'success':
        return paymentData ? (
          <PaymentSuccess
            paymentData={paymentData}
            onDone={goHome}
          />
        ) : null
      case 'home':
      default:
        return (
          <Home
            onScanPress={() => setScreen('scanner')}
          />
        )
    }
  }

  return (
    <SnackbarProvider maxSnack={3}>
      <WalletProvider manager={walletManager}>
        <div className="app-shell">
          {renderScreen()}
          <InstallPrompt />
        </div>
      </WalletProvider>
    </SnackbarProvider>
  )
}
