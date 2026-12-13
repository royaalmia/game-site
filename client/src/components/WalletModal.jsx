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
  onClose,
  user,
  onBalanceUpdate,
  initialTab = 'deposit',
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

  // Deposit Form (2-step: 'select' | 'checkout')
  const [depositStep, setDepositStep] = useState('select');
  const [depositMethod, setDepositMethod] = useState('bKash');
  const [depositAmount, setDepositAmount] = useState(defaultAmount ? String(defaultAmount) : '500');
  const [senderNumber, setSenderNumber] = useState(availableNumbers[0] || '');
  const [trxId, setTrxId] = useState('');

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
    bKash: { bg: 'bg-[#e2136e]', label: 'BKASH Deposit' },
    Nagad: { bg: 'bg-[#f7941d]', label: 'NAGAD Deposit' },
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
      setDepositStep('select');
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
    setDepositStep('checkout');
  };

  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!trxId.trim()) {
      setError('Transaction ID (TrxID) is required!');
      return;
    }
    setLoading(true);
    try {
      await apiFetch('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          method: depositMethod,
          senderNumber: senderNumber.trim() || 'Not provided',
          amount: numericAmount,
          transactionId: trxId.trim().toUpperCase()
        })
      });

      setLastSubmittedAmount(numericAmount);
      setThankYouPopup('deposit');
      setSenderNumber(availableNumbers[0] || '');
      setTrxId('');
      setDepositStep('select');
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
    <div className={`${asPage ? 'max-w-md mx-auto pb-28 px-4' : 'bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh]'} relative`}>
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

      {/* Top Bar */}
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
              className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm rounded-2xl shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Proceed to Checkout ({numericAmount.toFixed(0)} BDT)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* ==================== RECHARGE STEP 2: PAYMENT CHECKOUT (MATCHING SCREENSHOT) ==================== */}
        {mode === 'deposit' && depositStep === 'checkout' && (
          <form onSubmit={handleDepositSubmit} className="bg-white text-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200">
            {/* Green Amount Header */}
            <div className="bg-[#0d7a5f] text-white p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-black font-mono tracking-tight">
                    BDT {numericAmount.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-emerald-100 mt-0.5">
                    Do not send more or less than this exact amount
                  </div>
                </div>
                <span className="text-[10px] font-black tracking-wider uppercase bg-white/15 px-2.5 py-1 rounded-lg">
                  PAY SERVICE
                </span>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {/* Exact Amount Warning */}
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-center text-[11px] text-rose-600 font-semibold leading-relaxed">
                If you change the amount (BDT {numericAmount.toFixed(2)}), your deposit will not be credited.
              </div>

              {/* Wallet Provider Banner */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Wallet Provider</label>
                <div className={`${(PROVIDER_STYLE[depositMethod]?.bg) || 'bg-slate-800'} text-white rounded-xl p-3 flex items-center gap-3 shadow-md`}>
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center p-1 shrink-0">
                    <PaymentMethodLogo method={depositMethod} customUrl={activeDepositLogo} size="sm" />
                  </div>
                  <span className="text-sm font-black tracking-wide">
                    {PROVIDER_STYLE[depositMethod]?.label || `${depositMethod.toUpperCase()} Deposit`}
                  </span>
                </div>
              </div>

              {/* Wallet No + Copy */}
              <div>
                <label className="text-xs font-bold text-slate-800 block">
                  Wallet No <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-500 block mb-1.5">
                  Send Money only to this {depositMethod} number
                </span>
                <div className="flex items-center justify-between bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5">
                  <span className="font-mono font-black text-base text-slate-900 tracking-wide">
                    {activeDepositNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeDepositNumber)}
                    className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedNumber ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedNumber ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Sender Mobile Number (Locked to Registered / Profile Numbers) */}
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Your Sender Number
                </label>
                {availableNumbers.length === 0 ? (
                  <div className="w-full bg-rose-50 border border-rose-300 rounded-xl px-3.5 py-2.5 text-xs text-rose-700 font-bold">
                    No phone number found. Please add your number in My Profile.
                  </div>
                ) : availableNumbers.length === 1 ? (
                  <div className="w-full bg-slate-100 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 font-mono font-bold flex items-center justify-between">
                    <span>{availableNumbers[0]}</span>
                    <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      Default
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {availableNumbers.map((num, idx) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setSenderNumber(num)}
                        className={`px-3 py-2.5 rounded-xl border-2 text-left transition cursor-pointer ${
                          senderNumber === num
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-[10px] font-bold uppercase text-slate-500 block">
                          {idx === 0 ? 'Primary' : 'Alternative'}
                        </span>
                        <span className="text-xs font-mono font-black">{num}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* TrxID Required Box */}
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Enter Transaction ID (TrxID) <span className="text-rose-600 font-black">(Required)</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="TrxID is required!"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  className="w-full bg-white border-2 border-rose-500 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-mono uppercase focus:outline-none focus:border-rose-600 placeholder:text-slate-400"
                />
              </div>

              {/* 4-Icon Send Money Visual Guide */}
              <div className="border border-slate-200 rounded-2xl p-3 bg-slate-50 space-y-2">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="border-2 border-rose-500 rounded-xl p-2 bg-white shadow-sm">
                    <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-1">
                      <Send className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-black text-rose-600 block leading-tight">Send Money</span>
                  </div>
                  <div className="p-2 opacity-50">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-1">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-600 block leading-tight">Recharge</span>
                  </div>
                  <div className="p-2 opacity-50">
                    <div className="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center mx-auto mb-1">
                      <Banknote className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-600 block leading-tight">Cash Out</span>
                  </div>
                  <div className="p-2 opacity-50">
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-1">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-600 block leading-tight">Payment</span>
                  </div>
                </div>
                <div className="text-center text-xs font-black text-rose-600 uppercase tracking-wide">
                  Send Money Only
                </div>
              </div>

              {/* Warning Notice */}
              <div className="text-[11px] text-slate-600 space-y-1 leading-relaxed">
                <div className="font-black text-slate-900">Notice:</div>
                <p className="text-rose-600 font-bold">
                  Please enter the Transaction ID accurately, otherwise verification will fail.
                </p>
                <p>
                  Make sure you send money from your personal {depositMethod} wallet to the {depositMethod} number above.
                </p>
              </div>

              {/* Confirm Payment Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#1a56db] hover:bg-[#1e40af] text-white font-black text-sm rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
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
