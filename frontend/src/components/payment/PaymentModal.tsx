import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, ShieldCheck, Smartphone, X } from 'lucide-react';
import { createPaymentOrderApi, PaymentItem, sandboxCheckoutApi } from '../../services/marketplace';
import { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

interface PaymentModalProps {
  bookingId: string;
  bookingCode: string;
  amount: number;
  serviceTitle: string;
  onClose: () => void;
  onSuccess: (payment: PaymentItem) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  bookingId,
  bookingCode,
  amount,
  serviceTitle,
  onClose,
  onSuccess,
}) => {
  const { showToast } = useToast();
  const [gateway, setGateway] = useState<'razorpay' | 'phonepe'>('razorpay');
  const [method, setMethod] = useState<'upi' | 'card' | 'netbanking' | 'wallet'>('upi');
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      const orderRes = await createPaymentOrderApi(bookingId, gateway);
      const orderId = orderRes.order.orderId as string;

      // In test/sandbox mode, execute server-verified sandbox checkout with cryptographic HMAC signature
      const payment = await sandboxCheckoutApi({ orderId, method });
      showToast(`Payment of ₹${amount} verified successfully!`, 'success');
      onSuccess(payment);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Payment could not be completed.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-brand-800 to-teal-700 text-white flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Secure Payment</h3>
            <p className="text-xs text-blue-100">Booking {bookingCode} • {serviceTitle}</p>
          </div>
          <button type="button" onClick={onClose} className="text-white/80 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-between border border-slate-200">
            <span className="text-sm font-medium text-slate-600">Total Payable</span>
            <span className="text-2xl font-extrabold text-slate-900">₹{amount}</span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
              Payment Gateway
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['razorpay', 'phonepe'] as const).map((gw) => (
                <button
                  key={gw}
                  type="button"
                  onClick={() => setGateway(gw)}
                  className={`py-2.5 px-3 rounded-xl border text-sm font-semibold capitalize transition ${
                    gateway === gw
                      ? 'border-brand-700 bg-brand-50 text-brand-800'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {gw === 'razorpay' ? 'Razorpay (Sandbox)' : 'PhonePe (Sandbox)'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'upi', label: 'UPI (GPay / PhonePe)', icon: Smartphone },
                { id: 'card', label: 'Debit / Credit Card', icon: CreditCard },
                { id: 'netbanking', label: 'Net Banking', icon: ShieldCheck },
                { id: 'wallet', label: 'Wallets', icon: CheckCircle2 },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMethod(item.id as typeof method)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition text-left ${
                      method === item.id
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-500 bg-blue-50/70 p-3 rounded-xl border border-blue-100">
            <ShieldCheck className="h-4 w-4 text-brand-700 shrink-0 mt-0.5" />
            <span>
              Payments are verified via server-side cryptographic signatures. We never store your
              card numbers or UPI PIN.
            </span>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handlePay}
            className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying Payment...
              </>
            ) : (
              `Pay ₹${amount} Securely`
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
