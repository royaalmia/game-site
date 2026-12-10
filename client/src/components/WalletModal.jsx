import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { apiFetch } from '../utils/api';
import { sound } from '../utils/sound';
import {
  X, Wallet, ArrowDownRight, ArrowUpRight, History,
  CheckCircle2, AlertTriangle, Copy, Check, ShieldCheck, Clock
} from 'lucide-react';

function PaymentMethodLogo({ method, customUrl }) {
  if (customUrl) {
    return (
      <img
        src={customUrl}
        alt={method}
        className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 shadow-sm"
      />
    );
  }
  const styles = {
    bKash: { bg: 'bg-[#e2136e]', short: 'bK' },
    Nagad: { bg: 'bg-[#f7941d]', short: 'Ng' },
    Rocket: { bg: 'bg-[#8c3494]', short: 'Rk' }
  }[method] || { bg: 'bg-slate-700', short: method.slice(0, 2) };

  return (
    <div className={`w-8 h-8 rounded-lg ${styles.bg} text-white font-black text-xs flex items-center justify-center shadow-sm`}>
      {styles.short}
    </div>
  );
}

export default function WalletModal({
  isOpen,
  onClose,
  user,
  onBalanceUpdate,
  initialTab = 'deposit',
  defaultAmount = ''
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'deposit');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [copiedNumber, setCopiedNumber] = useState(false);

  // Deposit Form
  const [depositMethod, setDepositMethod] = useState('bKash');
  const [depositAmount, setDepositAmount] = useState('100');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');

  // Withdraw Form
  const [withdrawMethod, setWithdrawMethod] = useState(user?.withdrawMethod || 'bKash');
  const [withdrawAmount, setWithdrawAmount] = useState('100');
  const [withdrawAccount, setWithdrawAccount] = useState(user?.withdrawNumber || '');

  // Thank You Popup State ('deposit' | 'withdraw' | null)
  const [thankYouPopup, setThankYouPopup] = useState(null);
  const [lastSubmittedAmount, setLastSubmittedAmount] = useState(0);
  const [error, setError] = useState('');

  const defaultNumbers = {
    bKash: '01711-000000 (Personal Send Money)',
    Nagad: '01811-000000 (Personal Send Money)',
    Rocket: '01911-000000 (Personal Send Money)'
  };

  const PAYMENT_META = {
    bKash: {
      tagColor: 'bg-[#e2136e]/20 text-rose-300'
    },
    Nagad: {
      tagColor: 'bg-[#f7941d]/20 text-amber-300'
    },
    Rocket: {
      tagColor: 'bg-[#8c3494]/20 text-purple-300'
    }
  };

  const fetchWalletSummary = async () => {
    try {
      const data = await apiFetch('/api/wallet/summary');
      setSummary(data);
      if (data.withdrawMethod) setWithdrawMethod(data.withdrawMethod);
      if (data.withdrawNumber) setWithdrawAccount(data.withdrawNumber);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (initialTab) setActiveTab(initialTab);
      if (defaultAmount) setDepositAmount(String(defaultAmount));
      setError('');
      setThankYouPopup(null);
      setWithdrawMethod(user?.withdrawMethod || 'bKash');
      setWithdrawAccount(user?.withdrawNumber || '');
      fetchWalletSummary();
    }
  }, [isOpen, initialTab, defaultAmount, user?.withdrawMethod, user?.withdrawNumber]);

  if (!isOpen) return null;

  const paymentNumbers = summary?.paymentNumbers || defaultNumbers;
  const paymentLogos = summary?.paymentLogos || {};
  const activeDepositNumber = paymentNumbers[depositMethod] || defaultNumbers[depositMethod];

  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const amt = parseFloat(depositAmount);
    try {
      await apiFetch('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          method: depositMethod,
          senderNumber,
          amount: amt,
          transactionId: trxId
        })
      });

      setLastSubmittedAmount(amt);
      setThankYouPopup('deposit');
      setSenderNumber('');
      setTrxId('');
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col max-h-[92vh] relative">
        {/* Thank You Popup Overlay */}
        {thankYouPopup && (
          <div className="absolute inset-0 z-30 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-5">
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

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => {
                    setThankYouPopup(null);
                    onClose();
                  }}
                  className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black rounded-xl text-xs shadow-lg cursor-pointer"
                >
                  Done
                </button>
                <button
                  onClick={() => setThankYouPopup(null)}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Stay Here
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-1.5">
                Wallet Cashier
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Available Balance:</span>
                <strong className="text-emerald-400 font-black font-mono text-sm">
                  {currentBal.toFixed(2)} BDT
                </strong>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 p-2 bg-slate-950/80 border-b border-slate-800 text-xs font-bold gap-1.5">
          <button
            onClick={() => { setActiveTab('deposit'); setError(''); }}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'deposit'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white bg-slate-900/40'
            }`}
          >
            <ArrowDownRight className="w-4 h-4" /> Deposit
          </button>
          <button
            onClick={() => { setActiveTab('withdraw'); setError(''); }}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'withdraw'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                : 'text-slate-400 hover:text-white bg-slate-900/40'
            }`}
          >
            <ArrowUpRight className="w-4 h-4" /> Withdraw
          </button>
          <button
            onClick={() => { setActiveTab('history'); setError(''); }}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'history'
                ? 'bg-slate-800 text-white font-black'
                : 'text-slate-400 hover:text-white bg-slate-900/40'
            }`}
          >
            <History className="w-4 h-4" /> History
          </button>
        </div>

        {/* Main Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 text-xs">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. DEPOSIT TAB */}
          {activeTab === 'deposit' && (
            <form onSubmit={handleDepositSubmit} className="space-y-4">
              <div>
                <label className="font-bold text-slate-300 block mb-1.5">
                  1. Select Payment Method:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['bKash', 'Nagad', 'Rocket'].map(m => {
                    const isSel = depositMethod === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setDepositMethod(m)}
                        className={`py-2.5 px-3 rounded-2xl border text-xs font-black transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                          isSel
                            ? 'border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/30'
                            : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <PaymentMethodLogo method={m} customUrl={paymentLogos[m]} />
                        <span>{m}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Send Money Guide & Copy Box */}
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    <strong className="text-white">Send Money</strong> to this {depositMethod} number:
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${PAYMENT_META[depositMethod].tagColor}`}>
                    Personal
                  </span>
                </div>

                <div className="flex items-center justify-between font-mono font-black text-amber-400 bg-slate-900 border border-slate-800 p-2.5 rounded-xl gap-2">
                  <span className="text-sm tracking-wide truncate">{activeDepositNumber}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(activeDepositNumber)}
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold text-[11px] flex items-center gap-1 transition shrink-0 cursor-pointer"
                  >
                    {copiedNumber ? <Check className="w-3.5 h-3.5 text-emerald-950" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedNumber ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <p className="text-[10px] text-slate-400 leading-relaxed">
                  After sending money, enter your sender mobile number and Transaction ID (TrxID) below. Admin will verify and approve your deposit.
                </p>
              </div>

              {/* Preset Amount Chips */}
              <div>
                <label className="font-bold text-slate-300 block mb-1.5">
                  2. Deposit Amount (BDT):
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mb-2">
                  {['50', '100', '200', '500', '1000', '2000'].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setDepositAmount(amt)}
                      className={`py-2 rounded-xl border text-xs font-mono font-bold transition cursor-pointer ${
                        depositAmount === amt
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 font-black'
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
                  min="20"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="Enter custom amount (min 20 BDT)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              {/* Sender Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-400 block mb-1">Sender Mobile Number:</label>
                  <input
                    type="text"
                    required
                    placeholder="01XXXXXXXXX"
                    value={senderNumber}
                    onChange={(e) => setSenderNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-400 block mb-1">Transaction ID (TrxID):</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BL9A7K8"
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono uppercase focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm rounded-2xl shadow-xl shadow-emerald-500/20 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <ArrowDownRight className="w-4 h-4" />
                {loading ? 'Submitting...' : `Submit Deposit (${depositAmount || 0} BDT)`}
              </button>
            </form>
          )}

          {/* 2. WITHDRAW TAB */}
          {activeTab === 'withdraw' && (
            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
              {/* Balance Notice */}
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-amber-300 block">Withdrawable Balance:</span>
                  <span className="text-base font-black text-white font-mono">{currentBal.toFixed(2)} BDT</span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium">Minimum 50 BDT</span>
              </div>

              {/* Method Selector */}
              <div>
                <label className="font-bold text-slate-300 block mb-1.5">1. Receive Method:</label>
                <div className="grid grid-cols-3 gap-2">
                  {['bKash', 'Nagad', 'Rocket'].map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setWithdrawMethod(m)}
                      className={`py-2.5 px-3 rounded-2xl border text-xs font-black transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                        withdrawMethod === m
                          ? 'border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/30'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <PaymentMethodLogo method={m} customUrl={paymentLogos[m]} />
                      <span>{m}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Account Number */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-400">
                    2. Your {withdrawMethod} Personal Number:
                  </label>
                  {(summary?.withdrawNumber || user?.withdrawNumber) && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                      Default from Profile
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="01XXXXXXXXX"
                  value={withdrawAccount}
                  onChange={(e) => setWithdrawAccount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                />
                {!(summary?.withdrawNumber || user?.withdrawNumber) && (
                  <p className="text-[10px] text-slate-500 mt-1">
                    Tip: You can save your default withdrawal number in your Profile.
                  </p>
                )}
              </div>

              {/* Amount */}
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
                  min="50"
                  max={currentBal}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Enter amount (min 50 BDT)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
                />
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-[10px] text-slate-400 space-y-1">
                <p className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" /> 0% Withdrawal Fee • 15–45 Min Processing
                </p>
                <p>No extra fee is charged on withdrawals. Requests are processed within 15–45 minutes after Admin approval.</p>
              </div>

              <button
                type="submit"
                disabled={loading || currentBal < 50}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black text-sm rounded-2xl shadow-xl glow-gold transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ArrowUpRight className="w-4 h-4" />
                {loading ? 'Submitting...' : `Request Withdrawal (${withdrawAmount || 0} BDT)`}
              </button>
            </form>
          )}

          {/* 3. HISTORY TAB */}
          {activeTab === 'history' && (
            <div className="space-y-2">
              <h4 className="font-bold text-slate-300 mb-2">Recent Transactions:</h4>
              {(!summary?.recentTransactions || summary.recentTransactions.length === 0) ? (
                <div className="p-6 bg-slate-950/60 rounded-2xl border border-slate-800 text-center text-slate-400">
                  No transactions recorded yet.
                </div>
              ) : (
                summary.recentTransactions.map(tx => (
                  <div
                    key={tx.id}
                    className="p-3 bg-slate-950 border border-slate-800/80 rounded-2xl flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-white block capitalize text-xs">
                        {tx.type.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleDateString()} • {tx.note || tx.paymentMethod || 'Wallet'}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className={`font-mono font-black text-xs block ${
                        tx.amount > 0 && ['deposit', 'match_win', 'casino_win', 'daily_bonus', 'refund', 'referral_bonus'].includes(tx.type)
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}>
                        {['deposit', 'match_win', 'casino_win', 'daily_bonus', 'refund', 'referral_bonus'].includes(tx.type) ? '+' : '-'}
                        {Math.abs(tx.amount).toFixed(2)} BDT
                      </span>
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded ${
                        tx.status === 'completed' || tx.status === 'approved'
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
          )}
        </div>
      </div>
    </div>
  );
}
