import { useState } from 'react'
import { useWallet } from '@txnlab/use-wallet-react'
import { algo, AlgorandClient } from '@algorandfoundation/algokit-utils'
import { useSnackbar } from 'notistack'
import { ArrowLeft, Wallet, ArrowRightLeft } from 'lucide-react'
import type { PaymentData } from './App'
import { calculatePayment, formatAlgo, formatINR } from './utils/oracle'
import { ellipseAddress } from './utils/ellipseAddress'
import { getAlgodConfigFromViteEnvironment } from './utils/network/getAlgoClientConfigs'

// Hardcoded treasury wallet (placeholder testnet address)
const TREASURY_ADDRESS = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ'

interface CheckoutProps {
  paymentData: PaymentData
  onSuccess: (txnId: string) => void
  onBack: () => void
}

const Checkout = ({ paymentData, onSuccess, onBack }: CheckoutProps) => {
  const [loading, setLoading] = useState(false)
  const { transactionSigner, activeAddress } = useWallet()
  const { enqueueSnackbar } = useSnackbar()

  const breakdown = calculatePayment(paymentData.fiatAmount)

  const handleConfirmPayment = async () => {
    if (!activeAddress || !transactionSigner) {
      enqueueSnackbar('Please connect your wallet first', { variant: 'warning' })
      return
    }

    setLoading(true)

    try {
      const algodConfig = getAlgodConfigFromViteEnvironment()
      const algorand = AlgorandClient.fromConfig({ algodConfig })

      // Convert ALGO to the proper AlgoAmount type
      const algoAmount = algo(breakdown.totalAlgo)

      enqueueSnackbar('Waiting for wallet signature...', { variant: 'info' })

      const result = await algorand.send.payment({
        signer: transactionSigner,
        sender: activeAddress,
        receiver: TREASURY_ADDRESS,
        amount: algoAmount,
        note: `CBPay: ${paymentData.merchant} - ${formatINR(paymentData.fiatAmount)}`,
      })

      const txnId = result.txIds[0]
      enqueueSnackbar('Payment successful!', { variant: 'success' })
      onSuccess(txnId)
    } catch (err) {
      console.error('Payment failed:', err)
      enqueueSnackbar('Payment failed. Please try again.', { variant: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Get merchant initial for avatar
  const merchantInitial = paymentData.merchant.charAt(0).toUpperCase()

  return (
    <div className="checkout-screen" id="checkout-screen">
      {/* Header */}
      <div className="checkout-header">
        <button className="checkout-back" onClick={onBack} id="checkout-back">
          <ArrowLeft size={20} />
        </button>
        <span className="checkout-header-title">Confirm Payment</span>
      </div>

      {/* Merchant Info */}
      <div className="checkout-merchant">
        <div className="checkout-merchant-avatar">
          {merchantInitial}
        </div>
        <div className="checkout-merchant-name">{paymentData.merchant}</div>
      </div>

      {/* Amount */}
      <div className="checkout-amount">
        <div className="checkout-amount-value">{formatINR(paymentData.fiatAmount)}</div>
        <div className="checkout-amount-algo">
          <ArrowRightLeft size={14} />
          {formatAlgo(breakdown.totalAlgo)} ALGO
        </div>
      </div>

      {/* Receipt Breakdown */}
      <div className="receipt-card" id="receipt-breakdown">
        <div className="receipt-row">
          <span className="receipt-label">Base Amount</span>
          <span className="receipt-value">{formatINR(breakdown.baseAmountINR)}</span>
        </div>
        <div className="receipt-row">
          <span className="receipt-label">Platform / TDS Fee (1%)</span>
          <span className="receipt-value">{formatINR(breakdown.feeINR)}</span>
        </div>
        <div className="receipt-row">
          <span className="receipt-label">Exchange Rate</span>
          <span className="receipt-value">1 ALGO = ₹{breakdown.algoRate}</span>
        </div>
        <div className="receipt-row receipt-row-total">
          <span className="receipt-label">Total</span>
          <span className="receipt-value">{formatAlgo(breakdown.totalAlgo)} ALGO</span>
        </div>
      </div>

      {/* Payment Source */}
      {activeAddress && (
        <div className="payment-source" id="payment-source">
          <div className="payment-source-icon">
            <Wallet size={18} />
          </div>
          <div>
            <div className="payment-source-label">Paying from</div>
            <div className="payment-source-address">{ellipseAddress(activeAddress)}</div>
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="checkout-cta">
        <button
          className={`btn btn-xl btn-primary ${loading ? '' : ''}`}
          onClick={handleConfirmPayment}
          disabled={loading || !activeAddress}
          id="confirm-payment-btn"
        >
          {loading ? (
            <>
              <div className="spinner" />
              Processing...
            </>
          ) : (
            'Confirm Payment'
          )}
        </button>
      </div>
    </div>
  )
}

export default Checkout
