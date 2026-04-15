import { useEffect, useMemo, useState } from 'react'
import { useWallet, Wallet, WalletId } from '@txnlab/use-wallet-react'

interface ConnectWalletInterface {
  openModal: boolean
  closeModal: () => void
}

const ConnectWallet = ({ openModal, closeModal }: ConnectWalletInterface) => {
  const { wallets, activeAddress } = useWallet()
  const [connectingWalletId, setConnectingWalletId] = useState<string | null>(null)
  const [connectionError, setConnectionError] = useState<string | null>(null)

  const isKmd = (wallet: Wallet) => wallet.id === WalletId.KMD
  const isLocalnet = import.meta.env.VITE_ALGOD_NETWORK === 'localnet'

  const sortedWallets = useMemo(() => {
    if (!wallets) return []

    const walletPriority: Partial<Record<WalletId, number>> = {
      [WalletId.PERA]: 0,
      [WalletId.DEFLY]: 1,
      [WalletId.EXODUS]: 2,
      [WalletId.KMD]: 3,
    }

    return [...wallets].sort((left, right) => {
      const leftPriority = walletPriority[left.id] ?? Number.MAX_SAFE_INTEGER
      const rightPriority = walletPriority[right.id] ?? Number.MAX_SAFE_INTEGER
      return leftPriority - rightPriority
    })
  }, [wallets])

  useEffect(() => {
    if (openModal && activeAddress) {
      closeModal()
    }
  }, [activeAddress, closeModal, openModal])

  useEffect(() => {
    if (!openModal || activeAddress) return

    const connectedWallet = sortedWallets.find((wallet) => wallet.isConnected && wallet.accounts.length > 0)
    if (!connectedWallet) return

    connectedWallet.setActive()
    connectedWallet.setActiveAccount(connectedWallet.accounts[0].address)
  }, [activeAddress, openModal, sortedWallets])

  if (!openModal) return null

  const handleConnect = async (wallet: Wallet) => {
    setConnectionError(null)
    setConnectingWalletId(wallet.id)

    try {
      const connectedAccounts = await wallet.connect()
      if (connectedAccounts.length > 0) {
        wallet.setActive()
        wallet.setActiveAccount(connectedAccounts[0].address)
      }
    } catch (error) {
      console.error(`Failed to connect ${wallet.metadata.name}:`, error)
      setConnectionError(`Unable to connect ${wallet.metadata.name}. Please try again.`)
    } finally {
      setConnectingWalletId(null)
    }
  }

  return (
    <div className="modal-overlay" onClick={closeModal} id="connect-wallet-modal">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />

        <h3 className="modal-title">
          {activeAddress ? 'Wallet Connected' : 'Connect Wallet'}
        </h3>

        {activeAddress && (
          <div style={{ marginBottom: 'var(--space-4)' }}>
            <div className="payment-source" style={{ marginLeft: 0, marginRight: 0 }}>
              <div className="payment-source-icon">
                <span style={{ fontSize: '14px' }}>✓</span>
              </div>
              <div>
                <div className="payment-source-label">Connected</div>
                <div className="payment-source-address" style={{ fontSize: '0.8rem' }}>
                  {activeAddress}
                </div>
              </div>
            </div>
          </div>
        )}

        {!activeAddress && isLocalnet && (
          <div style={{ marginBottom: 'var(--space-4)', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            Pera Wallet QR connect is available on `testnet` or `mainnet`. The current frontend environment is still using `localnet`, so only the LocalNet wallet can be shown here.
          </div>
        )}

        {connectionError && (
          <div style={{ marginBottom: 'var(--space-4)', fontSize: '0.9rem', color: 'var(--color-error)' }}>
            {connectionError}
          </div>
        )}

        {!activeAddress &&
          sortedWallets.map((wallet) => (
            <button
              data-test-id={`${wallet.id}-connect`}
              className="wallet-option"
              key={`provider-${wallet.id}`}
              onClick={() => void handleConnect(wallet)}
              disabled={connectingWalletId !== null}
            >
              {!isKmd(wallet) && (
                <img
                  alt={`wallet_icon_${wallet.id}`}
                  src={wallet.metadata.icon}
                />
              )}
              <span>
                {connectingWalletId === wallet.id
                  ? `Connecting ${wallet.metadata.name}...`
                  : isKmd(wallet)
                    ? 'LocalNet Wallet'
                    : wallet.metadata.name}
              </span>
            </button>
          ))}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
          <button
            data-test-id="close-wallet-modal"
            className="btn btn-md btn-outline"
            onClick={closeModal}
            style={{ width: '100%' }}
          >
            Close
          </button>
          {activeAddress && (
            <button
              className="btn btn-md"
              data-test-id="logout"
              style={{ width: '100%', background: 'var(--color-error-light)', color: 'var(--color-error)' }}
              onClick={async () => {
                if (wallets) {
                  const activeWallet = wallets.find((w) => w.isActive)
                  if (activeWallet) {
                    await activeWallet.disconnect()
                  } else {
                    localStorage.removeItem('@txnlab/use-wallet:v3')
                    window.location.reload()
                  }
                }
              }}
            >
              Disconnect Wallet
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ConnectWallet
