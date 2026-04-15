import { useState } from 'react'
import { Check, Copy, CheckCheck } from 'lucide-react'
import type { PaymentData } from './App'
import { formatINR } from './utils/oracle'
import { ellipseAddress } from './utils/ellipseAddress'

interface PaymentSuccessProps {
  paymentData: PaymentData
  onDone: () => void
}

const PaymentSuccess = ({ paymentData, onDone }: PaymentSuccessProps) => {
  const [copied, setCopied] = useState(false)

  const txnId = paymentData.txnId || 'XXXX...XXXX'

  const handleCopyTxnId = async () => {
    if (paymentData.txnId) {
      try {
        await navigator.clipboard.writeText(paymentData.txnId)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch {
        // Clipboard API may fail in some contexts
      }
    }
  }

  return (
    <div className="success-screen" id="success-screen">
      {/* Animated Checkmark */}
      <div className="success-checkmark-container">
        <Check className="success-checkmark" size={56} strokeWidth={3} />
      </div>

      {/* Success Text */}
      <h1 className="success-title">Payment Successful!</h1>
      <p className="success-subtitle">
        {formatINR(paymentData.fiatAmount)} paid to {paymentData.merchant}
      </p>

      {/* Transaction ID */}
      {paymentData.txnId && (
        <div className="success-txn-id" onClick={handleCopyTxnId} id="txn-id-display">
          <div>
            <div className="success-txn-label">Transaction ID</div>
            <div className="success-txn-value">{ellipseAddress(txnId)}</div>
          </div>
          <div className="success-txn-copy">
            {copied ? <CheckCheck size={16} /> : <Copy size={16} />}
          </div>
        </div>
      )}

      {/* Done Button */}
      <button
        className="btn btn-xl btn-success"
        onClick={onDone}
        id="done-btn"
        style={{ maxWidth: 320 }}
      >
        Done
      </button>
    </div>
  )
}

export default PaymentSuccess
