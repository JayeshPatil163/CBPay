import { useWallet } from '@txnlab/use-wallet-react'
import { useState, useEffect } from 'react'
import { AlgorandClient } from '@algorandfoundation/algokit-utils'
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  ScanLine,
  Coffee,
  ShoppingBag,
  Zap,
  Fuel,
} from 'lucide-react'
import ConnectWallet from './components/ConnectWallet'
import BottomNav from './components/BottomNav'
import { ellipseAddress } from './utils/ellipseAddress'
import { getAlgodConfigFromViteEnvironment } from './utils/network/getAlgoClientConfigs'

interface HomeProps {
  onScanPress: () => void
}

// --- Dummy Recent Transactions ---
const DUMMY_TRANSACTIONS = [
  {
    id: '1',
    merchant: 'Starbucks Coffee',
    time: 'Today, 2:30 PM',
    amountINR: 350,
    amountAlgo: 23.33,
    icon: Coffee,
    iconClass: 'txn-icon-green',
    initial: 'S',
  },
  {
    id: '2',
    merchant: 'Amazon Pay',
    time: 'Today, 11:15 AM',
    amountINR: 1299,
    amountAlgo: 86.6,
    icon: ShoppingBag,
    iconClass: 'txn-icon-blue',
    initial: 'A',
  },
  {
    id: '3',
    merchant: 'Electricity Bill',
    time: 'Yesterday, 6:45 PM',
    amountINR: 890,
    amountAlgo: 59.33,
    icon: Zap,
    iconClass: 'txn-icon-purple',
    initial: 'E',
  },
  {
    id: '4',
    merchant: 'Shell Petrol Pump',
    time: 'Yesterday, 9:00 AM',
    amountINR: 2500,
    amountAlgo: 166.67,
    icon: Fuel,
    iconClass: 'txn-icon-orange',
    initial: 'S',
  },
]

const Home = ({ onScanPress }: HomeProps) => {
  const [openWalletModal, setOpenWalletModal] = useState(false)
  const [algoBalance, setAlgoBalance] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState('home')
  const { activeAddress, activeWallet, activeWalletAccounts, activeAccount } = useWallet()

  // Fetch ALGO balance
  useEffect(() => {
    const fetchBalance = async () => {
      if (!activeAddress) {
        setAlgoBalance(null)
        return
      }
      try {
        const algodConfig = getAlgodConfigFromViteEnvironment()
        const algorand = AlgorandClient.fromConfig({ algodConfig })
        const info = await algorand.account.getInformation(activeAddress)
        // balance is in microAlgos
        const balanceInAlgo = Number(info.balance) / 1_000_000
        setAlgoBalance(balanceInAlgo)
      } catch (err) {
        console.error('Failed to fetch balance:', err)
        setAlgoBalance(null)
      }
    }
    fetchBalance()
  }, [activeAddress])

  const handleTabChange = (tab: string) => {
    if (tab === 'scan') {
      onScanPress()
      return
    }
    setActiveTab(tab)
  }

  const fiatEquivalent = algoBalance !== null ? (algoBalance * 15).toFixed(0) : '—'
  const networkName = String(import.meta.env.VITE_ALGOD_NETWORK || '').toUpperCase()

  const renderHomeTab = () => (
    <>
      {/* Balance Card */}
      <div className="balance-card" id="balance-card">
        {activeAddress ? (
          <>
            <div className="balance-label">Available Balance</div>
            <div className="balance-amount">
              {algoBalance !== null ? algoBalance.toFixed(2) : '—'}
              <span className="balance-amount-unit">ALGO</span>
            </div>
            <div className="balance-fiat">≈ ₹{fiatEquivalent}</div>
          </>
        ) : (
          <div className="balance-not-connected">
            <Wallet size={32} strokeWidth={1.5} />
            <p>Connect your wallet to get started</p>
            <button
              className="btn btn-sm"
              style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}
              onClick={() => setOpenWalletModal(true)}
            >
              Connect Pera Wallet
            </button>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <div className="quick-action" id="action-send">
          <div className="quick-action-icon">
            <ArrowUpRight size={22} />
          </div>
          <span className="quick-action-label">Send</span>
        </div>
        <div className="quick-action" id="action-receive">
          <div className="quick-action-icon">
            <ArrowDownLeft size={22} />
          </div>
          <span className="quick-action-label">Receive</span>
        </div>
        <div className="quick-action" id="action-history">
          <div className="quick-action-icon">
            <Clock size={22} />
          </div>
          <span className="quick-action-label">History</span>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="section" id="recent-transactions">
        <div className="section-header">
          <h2 className="section-title">Recent Transactions</h2>
          <span className="section-action">See all</span>
        </div>
        <div className="txn-list">
          {DUMMY_TRANSACTIONS.map((txn) => (
            <div className="txn-item" key={txn.id}>
              <div className={`txn-icon ${txn.iconClass}`}>
                {txn.initial}
              </div>
              <div className="txn-details">
                <div className="txn-merchant">{txn.merchant}</div>
                <div className="txn-time">{txn.time}</div>
              </div>
              <div className="txn-amount">
                <div className="txn-amount-value">-₹{txn.amountINR.toLocaleString('en-IN')}</div>
                <div className="txn-amount-algo">{txn.amountAlgo} ALGO</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAB: Scan to Pay */}
      <div className="fab-container">
        <button className="fab" id="scan-fab" onClick={onScanPress}>
          <ScanLine size={22} />
          Scan to Pay
        </button>
      </div>
    </>
  )

  const renderProfileTab = () => (
    <div className="profile-page" id="profile-page">
      <div className="profile-card">
        <h2 className="profile-title">Profile</h2>
        {!activeAddress && (
          <>
            <p className="profile-description">
              CBPay lets you pay merchants with ALGO while keeping checkout simple and fast. Connect your Pera Wallet to start payments and see wallet details here.
            </p>
            <ol className="profile-steps">
              <li>Tap `Connect Wallet`</li>
              <li>Select Pera Wallet</li>
              <li>Scan the QR code in your Pera app and approve</li>
            </ol>
            <button className="btn btn-md btn-primary" onClick={() => setOpenWalletModal(true)}>
              Connect Pera Wallet
            </button>
          </>
        )}
        {activeAddress && (
          <div className="profile-info-list">
            <div className="profile-info-item">
              <span className="profile-info-label">Wallet Provider</span>
              <span className="profile-info-value">{activeWallet?.metadata.name ?? 'Unknown'}</span>
            </div>
            <div className="profile-info-item">
              <span className="profile-info-label">Wallet ID</span>
              <span className="profile-info-value">{activeWallet?.id ?? 'Unknown'}</span>
            </div>
            <div className="profile-info-item">
              <span className="profile-info-label">Network</span>
              <span className="profile-info-value">{networkName || 'Unknown'}</span>
            </div>
            <div className="profile-info-item">
              <span className="profile-info-label">Active Account</span>
              <span className="profile-info-value">{activeAccount?.name || 'No account name'}</span>
            </div>
            <div className="profile-info-item profile-info-item-address">
              <span className="profile-info-label">Active Address</span>
              <span className="profile-info-value profile-address">{activeAddress}</span>
            </div>
            <div className="profile-info-item">
              <span className="profile-info-label">Connected Accounts</span>
              <span className="profile-info-value">{activeWalletAccounts?.length ?? 0}</span>
            </div>
            {!!activeWalletAccounts?.length && (
              <div className="profile-addresses">
                {activeWalletAccounts.map((account) => (
                  <div className="profile-address-item" key={account.address}>
                    <div className="profile-address-name">{account.name || 'Unnamed Account'}</div>
                    <div className="profile-address">{account.address}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <div className="screen">
        {/* Header */}
        <header className="header" id="home-header">
          <div className="header-logo">
            <img src="/icon-192.svg" alt="CBPay" className="header-logo-icon" />
            <div className="header-logo-text">
              CB<span>Pay</span>
            </div>
          </div>

          <button
            id="connect-wallet-btn"
            className="btn btn-wallet"
            onClick={() => setOpenWalletModal(true)}
          >
            <Wallet size={16} />
            {activeAddress ? ellipseAddress(activeAddress) : 'Connect Wallet'}
          </button>
        </header>

        {activeTab === 'home' ? renderHomeTab() : renderProfileTab()}
      </div>

      {/* Bottom Navigation */}
      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />

      {/* Wallet Modal */}
      <ConnectWallet
        openModal={openWalletModal}
        closeModal={() => setOpenWalletModal(false)}
      />
    </>
  )
}

export default Home
