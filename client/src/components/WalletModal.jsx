import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { apiFetch } from '../utils/api';
import { sound } from '../utils/sound';
import {
  X, ArrowLeft, ArrowDownRight, ArrowUpRight,
  CheckCircle2, AlertTriangle, Copy, Check, ShieldCheck, Clock,
  Send, Smartphone, Banknote, ShoppingBag, ArrowRight
} from 'lucide-react';

function PaymentMethodLogo({ method, customUrl, size = 'md' }) {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  if (customUrl) {
    return (
      <img
        src={customUrl}
        alt={method}
        className={`${dim} rounded-lg object-contain bg-white p-0.5 shadow-sm shrink-0`}
      />
    );
  }
  const key = (method || '').toLowerCase();
  if (key.includes('bkash')) {
    return (
      <div className={`${dim} rounded-lg bg-[#e2136e] flex items-center justify-center shadow-sm shrink-0 p-1`}>
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <path d="M5,16 L17,6 L15,15 L27,13 L18,24 L15,18 Z" fill="#ffffff" />
          <path d="M17,6 L22,12 L15,15 Z" fill="#fbcfe8" />
        </svg>
      </div>
    );
  }
  if (key.includes('nagad')) {
    return (
      <div className={`${dim} rounded-lg bg-gradient-to-br from-[#f7941d] to-[#ed1c24] flex items-center justify-center shadow-sm shrink-0 p-1`}>
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <circle cx="16" cy="17" r="9" fill="#ffffff" />
          <path d="M16,6 C20,10 21,15 16,20 C12,16 12,11 16,6 Z" fill="#ed1c24" />
        </svg>
      </div>
    );
  }
  if (key.includes('rocket')) {
    return (
      <div className={`${dim} rounded-lg bg-[#8c3494] flex items-center justify-center shadow-sm shrink-0 p-1`}>
        <svg viewBox="0 0 32 32" className="w-full h-full">
          <path d="M16,4 C21,9 22,17 19,23 L13,23 C10,17 11,9 16,4 Z" fill="#ffffff" />
          <circle cx="16" cy="13" r="2.5" fill="#8c3494" />
          <path d="M13,20 L9,25 L13,23 Z M19,20 L23,25 L19,23 Z" fill="#f5d0fe" />
        </svg>
      </div>
    );
  }
  return (
    <div className={`${dim} rounded-lg bg-slate-700 text-white font-black text-xs flex items-center justify-center shadow-sm shrink-0`}>
      {(method || 'PM').slice(0, 2).toUpperCase()}
    </div>
  );
}

export default function WalletModal({
  isOpen = true,
  asPage = false,
  standaloneGateway = false,
  onClose,
  user,
  onBalanceUpdate,
  initialTab = 'deposit',
  initialStep = 'select',
  initialMethod = 'bKash',
  defaultAmount = ''
}) {
  const mode = initialTab === 'withdraw' ? 'withdraw' : 'deposit';
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [copiedNumber, setCopiedNumber] = useState(false);

  // Available verified profile numbers (Primary + optional Alternative)
  const availableNumbers = Array.from(
    new Set([user?.phone, user?.altPhone].map(n => (n || '').trim()).filter(Boolean))
  );

  // Deposit Form (4-step: 'select' | 'number' | 'checkout' | 'success')
  const [depositStep, setDepositStep] = useState(initialStep);
  const [depositMethod, setDepositMethod] = useState(initialMethod);
  const [depositAmount, setDepositAmount] = useState(defaultAmount ? String(defaultAmount) : '500');
  const [senderNumber, setSenderNumber] = useState(availableNumbers[0] || '');
  const [trxId, setTrxId] = useState('');
  const [lastTrxId, setLastTrxId] = useState('');
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [countdownSec, setCountdownSec] = useState(899); // 14m 59s

  useEffect(() => {
    if (depositStep !== 'checkout') return;
    setCountdownSec(899);
    const t = setInterval(() => {
      setCountdownSec(s => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [depositStep]);

  // Withdraw Form
  const [withdrawMethod, setWithdrawMethod] = useState(user?.withdrawMethod || 'bKash');
  const [withdrawAmount, setWithdrawAmount] = useState('100');
  const [withdrawAccount, setWithdrawAccount] = useState(availableNumbers[0] || '');

  // Thank You Popup State ('deposit' | 'withdraw' | null)
  const [thankYouPopup, setThankYouPopup] = useState(null);
  const [lastSubmittedAmount, setLastSubmittedAmount] = useState(0);
  const [error, setError] = useState('');

  const defaultNumbers = {
    bKash: '01711-000000',
    Nagad: '01811-000000',
    Rocket: '01911-000000'
  };

  const PROVIDER_STYLE = {
    bKash: { bg: 'bg-[#d81b60]', label: 'BKASH Deposit' },
    Nagad: { bg: 'bg-gradient-to-r from-[#e52d27] to-[#f7941d]', label: 'NAGAD Deposit' },
    Rocket: { bg: 'bg-[#8c3494]', label: 'ROCKET Deposit' }
  };

  const fetchWalletSummary = async () => {
    try {
      const data = await apiFetch('/api/wallet/summary');
      setSummary(data);
      if (data.withdrawMethod) setWithdrawMethod(data.withdrawMethod);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isOpen || asPage) {
      if (defaultAmount) setDepositAmount(String(defaultAmount));
      setError('');
      setDepositStep(initialStep);
      setDepositMethod(initialMethod);
      setThankYouPopup(null);
      setWithdrawMethod(user?.withdrawMethod || 'bKash');
      setSenderNumber(prev => (availableNumbers.includes(prev) ? prev : availableNumbers[0] || ''));
      setWithdrawAccount(prev => (availableNumbers.includes(prev) ? prev : availableNumbers[0] || ''));
      fetchWalletSummary();
    }
  }, [isOpen, asPage, initialTab, defaultAmount, user?.withdrawMethod, user?.phone, user?.altPhone]);

  if (!isOpen && !asPage) return null;

  const paymentNumbers = summary?.paymentNumbers || defaultNumbers;
  const paymentLogos = summary?.paymentLogos || {};
  const enabledPaymentMethods = (Array.isArray(summary?.paymentMethods) && summary.paymentMethods.length > 0
    ? summary.paymentMethods
    : [
        { id: 'bkash', name: 'bKash', number: paymentNumbers.bKash || defaultNumbers.bKash, logo: paymentLogos.bKash || '', enabled: true },
        { id: 'nagad', name: 'Nagad', number: paymentNumbers.Nagad || defaultNumbers.Nagad, logo: paymentLogos.Nagad || '', enabled: true },
        { id: 'rocket', name: 'Rocket', number: paymentNumbers.Rocket || defaultNumbers.Rocket, logo: paymentLogos.Rocket || '', enabled: true }
      ]
  ).filter(pm => pm.enabled !== false);

  const selectedDepositPm = enabledPaymentMethods.find(pm => pm.name === depositMethod) || enabledPaymentMethods[0] || { name: 'bKash', number: defaultNumbers.bKash, logo: '' };
  const minDeposit = summary?.minDeposit ?? 50;
  const minWithdraw = summary?.minWithdraw ?? 100;
  const activeDepositNumber = selectedDepositPm.number || paymentNumbers[depositMethod] || defaultNumbers[depositMethod] || '';
  const activeDepositLogo = selectedDepositPm.logo || paymentLogos[depositMethod] || '';
  const numericAmount = parseFloat(depositAmount) || 0;

  const handleProceedCheckout = (e) => {
    e.preventDefault();
    setError('');
    if (numericAmount < minDeposit) {
      setError(`Minimum deposit amount is ${minDeposit} BDT.`);
      return;
    }
    const payUrl = `${window.location.origin}/pay?method=${encodeURIComponent(depositMethod)}&amount=${encodeURIComponent(numericAmount)}`;
    const openedTab = window.open(payUrl, '_blank');
    if (openedTab) {
      if (onClose) onClose();
    } else {
      // Fallback if browser blocked popup
      setDepositStep('number');
    }
  };

  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!trxId.trim()) {
      setError('Transaction ID (TrxID) is required!');
      return;
    }
    const cleanTrx = trxId.trim().toUpperCase();
    setLoading(true);
    try {
      await apiFetch('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          method: depositMethod,
          senderNumber: senderNumber.trim() || 'Not provided',
          amount: numericAmount,
          transactionId: cleanTrx
        })
      });

      setLastSubmittedAmount(numericAmount);
      setLastTrxId(cleanTrx);
      setSenderNumber(availableNumbers[0] || '');
      setTrxId('');
      setDepositStep('success');
      sound.playWin();
      confetti({ particleCount: 60, spread: 55 });
      fetchWalletSummary();
      if (onBalanceUpdate) onBalanceUpdate();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const amt = parseFloat(withdrawAmount);
    try {
      await apiFetch('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({
          method: withdrawMethod,
          accountNo: withdrawAccount,
          amount: amt
        })
      });
      setLastSubmittedAmount(amt);
      setThankYouPopup('withdraw');
      sound.playWin();
      fetchWalletSummary();
      if (onBalanceUpdate) onBalanceUpdate();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(String(text).replace(/[^0-9]/g, ''));
    setCopiedNumber(true);
    setTimeout(() => setCopiedNumber(false), 2000);
  };

  const currentBal = summary?.balance ?? user?.balance ?? 0;
  const withdrawHistory = (summary?.recentTransactions || []).filter(tx => tx.type === 'withdraw');

  const content = (
    <div className={`${asPage ? `w-full max-w-md mx-auto ${standaloneGateway ? '' : 'pb-28 px-4'}` : 'bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]'} relative`}>
      {/* Thank You Popup Overlay */}
      {thankYouPopup && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-5">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto border ${
              thankYouPopup === 'deposit'
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
            }`}>
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <h3 className="text-xl font-black text-white">Thank You!</h3>

            {thankYouPopup === 'deposit' ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                Your deposit request of <strong className="text-emerald-400">{lastSubmittedAmount} BDT</strong> via {depositMethod} has been submitted. Your balance will be credited as soon as Admin approves it.
              </p>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Your withdrawal request of <strong className="text-amber-400">{lastSubmittedAmount} BDT</strong> to <strong className="text-white font-mono">{withdrawAccount}</strong> ({withdrawMethod}) has been received.
                </p>
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold flex items-center justify-center gap-1.5">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Processing time: 15–45 minutes after Admin approval.</span>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setThankYouPopup(null);
                if (onClose) onClose();
              }}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black rounded-xl text-xs shadow-lg cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Top Bar (Hidden in standalone /pay tab) */}
      {!standaloneGateway && (
      <div className={`${asPage ? 'mb-3 flex items-center justify-between' : 'p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60'}`}>
        {asPage ? (
          <>
            <button
              onClick={() => (depositStep === 'checkout' ? setDepositStep('select') : onClose && onClose())}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> {depositStep === 'checkout' ? 'Change Amount' : 'Back'}
            </button>
            <span className="text-xs font-black text-slate-300 uppercase tracking-wider">
              {mode === 'deposit' ? (depositStep === 'checkout' ? 'Payment Checkout' : 'Recharge') : 'Withdraws'}
            </span>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-black text-white">
                {mode === 'deposit' ? (depositStep === 'checkout' ? 'Payment Checkout' : 'Recharge Balance') : 'Withdraw Funds'}
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                ({currentBal.toFixed(2)} BDT)
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
      )}

      {/* Body */}
      <div className={`${asPage ? '' : 'p-4 sm:p-5 overflow-y-auto flex-1'} text-xs space-y-4`}>
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ==================== 1. RECHARGE VIEW (ONLY RECHARGE) ==================== */}
        {mode === 'deposit' && depositStep === 'select' && (
          <form onSubmit={handleProceedCheckout} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-400 font-semibold">Current Balance</span>
              <span className="text-base font-black font-mono text-emerald-400">{currentBal.toFixed(2)} BDT</span>
            </div>

            <div>
              <label className="font-bold text-slate-300 block mb-1.5">1. Select Payment Method:</label>
              <div className="grid grid-cols-3 gap-2">
                {enabledPaymentMethods.map(pm => (
                  <button
                    key={pm.id || pm.name}
                    type="button"
                    onClick={() => setDepositMethod(pm.name)}
                    className={`py-2.5 px-3 rounded-2xl border text-xs font-black transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      depositMethod === pm.name
                        ? 'border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/30'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <PaymentMethodLogo method={pm.name} customUrl={pm.logo} />
                    <span>{pm.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-300 block mb-1.5">2. Select Recharge Amount (BDT):</label>
              <div className="grid grid-cols-3 gap-2 mb-2">
                {['100', '200', '500', '1000', '2000', '5000'].map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setDepositAmount(amt)}
                    className={`py-2.5 rounded-xl border text-xs font-mono font-bold transition cursor-pointer ${
                      depositAmount === amt
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 font-black'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    {amt} BDT
                  </button>
                ))}
              </div>
              <input
                type="number"
                required
                min={minDeposit}
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder={`Or enter custom amount (min ${minDeposit} BDT)`}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-fit mx-auto px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs rounded-xl shadow-lg flex items-center justify-center cursor-pointer"
            >
              <span>Proceed to Checkout ({numericAmount.toFixed(0)} BDT)</span>
            </button>
          </form>
        )}

        {/* ==================== RECHARGE STEP 2A: SENDER NUMBER (SCREENSHOT #1) ==================== */}
        {mode === 'deposit' && depositStep === 'number' && (
          <div className="bg-white text-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200">
            {/* Merchant Header */}
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setDepositStep('select')}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-8 h-8 rounded-lg bg-[#1d4ed8] text-white font-black text-xs flex items-center justify-center">
                  B
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                    PAYING TO
                  </div>
                  <div className="text-xs font-black text-slate-900 mt-0.5">BD999.LIVE</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                  TOTAL DUE
                </div>
                <div className="text-sm font-black text-slate-900 font-mono mt-0.5">
                  {numericAmount.toLocaleString()} BDT
                </div>
              </div>
            </div>

            {/* Method Row */}
            <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PaymentMethodLogo method={depositMethod} customUrl={activeDepositLogo} size="sm" />
                <span className="text-xs font-black text-slate-900">{depositMethod}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase">
                INSTANT
              </span>
            </div>

            {/* Branded Colored Sender Number Banner */}
            <div className={`${PROVIDER_STYLE[depositMethod]?.bg || 'bg-[#d81b60]'} px-5 py-7 text-center space-y-4`}>
              <p className="text-white text-xs sm:text-sm font-bold">
                Enter the {depositMethod} number you will pay from.
              </p>

              {availableNumbers.length === 0 ? (
                <div className="bg-white rounded-xl p-3 text-xs text-rose-600 font-bold">
                  No phone number found. Please add your number in My Profile.
                </div>
              ) : availableNumbers.length === 1 ? (
                <div className="bg-white rounded-xl py-3 px-4 text-slate-900 font-mono font-black text-base tracking-wider shadow-md flex items-center justify-center gap-2">
                  <span>{availableNumbers[0]}</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {availableNumbers.map((num, idx) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setSenderNumber(num)}
                      className={`py-2.5 px-3 rounded-xl font-mono text-xs font-black transition cursor-pointer ${
                        senderNumber === num
                          ? 'bg-white text-slate-950 ring-2 ring-yellow-300 shadow-lg'
                          : 'bg-white/20 text-white hover:bg-white/30'
                      }`}
                    >
                      <span className="block text-[9px] uppercase opacity-75">
                        {idx === 0 ? 'Primary' : 'Alternative'}
                      </span>
                      {num}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Cancel / Submit */}
            <div className="p-4 grid grid-cols-2 gap-3 bg-white">
              <button
                type="button"
                onClick={() => setDepositStep('select')}
                className="py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={availableNumbers.length === 0}
                onClick={() => {
                  if (!senderNumber && availableNumbers[0]) setSenderNumber(availableNumbers[0]);
                  setDepositStep('checkout');
                }}
                className="py-3 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-50 text-white font-black text-xs shadow-md cursor-pointer"
              >
                Submit
              </button>
            </div>
          </div>
        )}

        {/* ==================== RECHARGE STEP 2B: SEND MONEY + TRXID (SCREENSHOT #2) ==================== */}
        {mode === 'deposit' && depositStep === 'checkout' && (
          <form onSubmit={handleDepositSubmit} className="bg-white text-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200">
            {/* Merchant Header */}
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setDepositStep('number')}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-8 h-8 rounded-lg bg-[#1d4ed8] text-white font-black text-xs flex items-center justify-center">
                  B
                </div>
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                    PAYING TO
                  </div>
                  <div className="text-xs font-black text-slate-900 mt-0.5">BD999.LIVE</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                  TOTAL DUE
                </div>
                <div className="text-sm font-black text-slate-900 font-mono mt-0.5">
                  {numericAmount.toLocaleString()} BDT
                </div>
              </div>
            </div>

            {/* Method Row */}
            <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PaymentMethodLogo method={depositMethod} customUrl={activeDepositLogo} size="sm" />
                <span className="text-xs font-black text-slate-900">{depositMethod}</span>
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-500">
                From: {senderNumber || availableNumbers[0]}
              </span>
            </div>

            <div className="p-4 space-y-3">
              {/* Instruction Box */}
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs text-slate-800 leading-relaxed">
                Open your <strong>{depositMethod}</strong> app, choose{' '}
                <strong className="text-blue-600">Send Money</strong>, then send exactly{' '}
                <strong className="text-blue-600">{numericAmount.toLocaleString()} BDT</strong>.
              </div>

              {/* Number + Exact Amount Copy Card */}
              <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100">
                <div className="p-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <span className="text-blue-600">SEND MONEY</span> TO THIS NUMBER
                    </div>
                    <div className="text-base font-mono font-black text-slate-900 mt-0.5">
                      {activeDepositNumber}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeDepositNumber)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-blue-600 text-xs font-bold cursor-pointer"
                  >
                    {copiedNumber ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="p-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      SEND EXACTLY
                    </div>
                    <div className="text-base font-mono font-black text-blue-600 mt-0.5">
                      {numericAmount.toLocaleString()} BDT
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(String(numericAmount));
                      setCopiedAmount(true);
                      setTimeout(() => setCopiedAmount(false), 1800);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-blue-600 text-xs font-bold cursor-pointer"
                  >
                    {copiedAmount ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {/* Waiting Countdown Row */}
              <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-bold text-blue-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
                  Waiting for your payment...
                </span>
                <span className="font-mono font-bold text-slate-600">
                  {Math.floor(countdownSec / 60)}m {String(countdownSec % 60).padStart(2, '0')}s left
                </span>
              </div>

              {/* Extra TrxID Input Box */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Enter Transaction ID (TrxID) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BKA9X23KLP"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-mono uppercase outline-none"
                />
              </div>

              {/* Blue Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-black text-sm rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </form>
        )}

        {/* ==================== RECHARGE STEP 3: SUCCESS RECEIPT (SCREENSHOT #3) ==================== */}
        {mode === 'deposit' && depositStep === 'success' && (
          <div className="bg-white text-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
              <Check className="w-8 h-8 stroke-[2.8]" />
            </div>

            <div>
              <h3 className="text-xl font-black text-slate-900">Payment Submitted</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Your deposit request has been received and is waiting for Admin verification.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Merchant</span>
                <span className="font-black text-slate-900">BD999.LIVE</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Method</span>
                <span className="font-black text-slate-900">{depositMethod}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono font-black text-slate-900">{lastTrxId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-mono font-black text-blue-600">
                  {lastSubmittedAmount.toLocaleString()} BDT
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-black text-[11px]">
                  Processing
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setDepositStep('select');
                if (window.opener && !window.opener.closed) {
                  try {
                    window.opener.location.href = '/';
                  } catch {}
                  window.close();
                  return;
                }
                window.close();
                setTimeout(() => {
                  if (onClose) {
                    onClose();
                  } else {
                    window.location.href = '/';
                  }
                }, 150);
              }}
              className="w-full py-3.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-black text-sm shadow-lg cursor-pointer"
            >
              Go Home
            </button>
          </div>
        )}

        {/* ==================== 2. WITHDRAW VIEW (ONLY WITHDRAW + WITHDRAW HISTORY) ==================== */}
        {mode === 'withdraw' && (
          <div className="space-y-4">
            <form onSubmit={handleWithdrawSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-amber-300 block">Withdrawable Balance:</span>
                  <span className="text-base font-black text-white font-mono">{currentBal.toFixed(2)} BDT</span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium">Minimum {minWithdraw} BDT</span>
              </div>

              <div>
                <label className="font-bold text-slate-300 block mb-1.5">1. Receive Method:</label>
                <div className="grid grid-cols-3 gap-2">
                  {enabledPaymentMethods.map(pm => (
                    <button
                      key={pm.id || pm.name}
                      type="button"
                      onClick={() => setWithdrawMethod(pm.name)}
                      className={`py-2.5 px-3 rounded-2xl border text-xs font-black transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                        withdrawMethod === pm.name
                          ? 'border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/30'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <PaymentMethodLogo method={pm.name} customUrl={pm.logo} />
                      <span>{pm.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-400 block mb-1.5">
                  2. Your {withdrawMethod} Personal Number:
                </label>
                {availableNumbers.length === 0 ? (
                  <div className="w-full bg-rose-500/15 border border-rose-500/40 rounded-xl px-3.5 py-2.5 text-xs text-rose-300 font-bold">
                    No phone number found. Please add your number in My Profile.
                  </div>
                ) : availableNumbers.length === 1 ? (
                  <div className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono font-bold flex items-center justify-between">
                    <span>{availableNumbers[0]}</span>
                    <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Default
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {availableNumbers.map((num, idx) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setWithdrawAccount(num)}
                        className={`px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                          withdrawAccount === num
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          {idx === 0 ? 'Primary' : 'Alternative'}
                        </span>
                        <span className="text-xs font-mono font-black">{num}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-300">3. Withdrawal Amount (BDT):</label>
                  <button
                    type="button"
                    onClick={() => setWithdrawAmount(String(Math.floor(currentBal)))}
                    className="text-[10px] font-bold text-amber-400 hover:underline cursor-pointer"
                  >
                    Max ({Math.floor(currentBal)} BDT)
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5 mb-2">
                  {['50', '100', '200', '500'].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setWithdrawAmount(amt)}
                      className={`py-2 rounded-xl border text-xs font-mono font-bold transition cursor-pointer ${
                        withdrawAmount === amt
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300 font-black'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {amt}
                    </button>
                  ))}
                </div>

                <input
                  type="number"
                  required
                  min={minWithdraw}
                  max={currentBal}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder={`Enter amount (min ${minWithdraw} BDT)`}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-[10px] text-slate-400 space-y-1">
                <p className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" /> 0% Withdrawal Fee • 15–45 Min Processing
                </p>
                <p>Requests are processed within 15–45 minutes after Admin approval.</p>
              </div>

              <button
                type="submit"
                disabled={loading || currentBal < minWithdraw}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black text-sm rounded-2xl shadow-xl glow-gold transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ArrowUpRight className="w-4 h-4" />
                {loading ? 'Submitting...' : `Request Withdrawal (${withdrawAmount || 0} BDT)`}
              </button>
            </form>

            {/* Only Withdraw History */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-2.5">
              <h4 className="font-bold text-slate-300 text-xs">Recent Withdrawals</h4>
              {withdrawHistory.length === 0 ? (
                <div className="p-4 bg-slate-950/60 rounded-2xl border border-slate-800 text-center text-slate-500 text-xs">
                  No withdrawal requests yet.
                </div>
              ) : (
                withdrawHistory.map(tx => (
                  <div
                    key={tx.id}
                    className="p-3 bg-slate-950 border border-slate-800/80 rounded-2xl flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-white block text-xs">
                        {tx.paymentMethod || 'Withdraw'} ({tx.accountNo || '—'})
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-black text-xs text-rose-400 block">
                        -{Math.abs(tx.amount).toFixed(2)} BDT
                      </span>
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded ${
                        tx.status === 'approved' || tx.status === 'completed'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : tx.status === 'pending'
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        {tx.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (asPage) return content;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md">
      {content}
    </div>
  );
}
