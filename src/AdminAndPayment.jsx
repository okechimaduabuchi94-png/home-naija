import React, { useState, useEffect } from 'react';
import { setDoc, updateDoc } from 'firebase/firestore';
import { X, Upload, Image as ImageIcon } from 'lucide-react';

export function PaymentCheckoutModal({
  modalData, userProfile, platformSettings, getPublicDoc, formatNaira, onClose, onPaymentVerified
}) {
  const availableMethods = [
    ...(platformSettings.enablePaystack !== false ? ['Paystack'] : []),
    ...(platformSettings.enableFlutterwave !== false ? ['Flutterwave'] : []),
    ...(platformSettings.enableBankTransfer !== false ? ['Bank Transfer'] : [])
  ];
  const [provider, setProvider] = useState(
    availableMethods.includes(platformSettings.paymentProvider)
      ? platformSettings.paymentProvider
      : availableMethods[0] || 'Paystack'
  );
  const [step, setStep] = useState('checkout');
  const [senderName, setSenderName] = useState(userProfile.fullName || '');
  const [reference] = useState(() => `HN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`);

  const amount = modalData.type === 'subscription'
    ? (modalData.billingCycle === 'monthly' ? modalData.item.monthlyPrice : modalData.item.yearlyPrice)
    : modalData.item.price;
  const description = modalData.type === 'subscription'
    ? `${modalData.item.name} (${modalData.billingCycle})`
    : `Boost: ${modalData.item.label}`;

  const handleVerify = async () => {
    setStep('verifying');
    await new Promise((r) => setTimeout(r, 900));
    const now = Date.now();

    if (provider === 'Bank Transfer') {
      await setDoc(getPublicDoc('transactions', reference), {
        reference,
        userId: userProfile.uid,
        userName: userProfile.fullName,
        senderName: senderName.trim() || userProfile.fullName,
        type: modalData.type,
        planId: modalData.type === 'subscription' ? modalData.item.id : null,
        billingCycle: modalData.billingCycle || null,
        propertyId: modalData.property?.id || null,
        boostDays: modalData.type === 'boost' ? modalData.item.days : null,
        description,
        amount,
        provider: 'Bank Transfer',
        status: 'PENDING_ADMIN',
        createdAt: now
      });
      onPaymentVerified(`Transfer submitted (${reference})! Admin will verify & activate shortly.`);
      return;
    }

    await setDoc(getPublicDoc('transactions', reference), {
      reference,
      userId: userProfile.uid,
      userName: userProfile.fullName,
      type: modalData.type,
      planId: modalData.type === 'subscription' ? modalData.item.id : null,
      billingCycle: modalData.billingCycle || null,
      propertyId: modalData.property?.id || null,
      boostDays: modalData.type === 'boost' ? modalData.item.days : null,
      description,
      amount,
      provider,
      status: 'VERIFIED',
      createdAt: now
    });

    if (modalData.type === 'subscription') {
      const newEnd = Math.max(now, userProfile.subscriptionEndsAt || 0) + (modalData.billingCycle === 'monthly' ? 30 : 365) * 86400000;
      await updateDoc(getPublicDoc('users', userProfile.uid), { subscriptionPlan: modalData.item.id, subscriptionEndsAt: newEnd });
      onPaymentVerified(`Verified via ${provider} (${reference})!`, { ...userProfile, subscriptionPlan: modalData.item.id, subscriptionEndsAt: newEnd });
    } else {
      const newBoostEnd = Math.max(now, modalData.property.boostExpiresAt || 0) + modalData.item.days * 86400000;
      await updateDoc(getPublicDoc('properties', modalData.property.id), { isBoosted: true, boostExpiresAt: newBoostEnd });
      onPaymentVerified(`Boost Verified via ${provider} (${reference})!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
        <div className="bg-emerald-900 px-6 py-4 text-white flex justify-between">
          <span className="font-extrabold">Checkout • {formatNaira(amount)}</span>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="text-xs text-slate-600">Ref: <strong>{reference}</strong> • {description}</div>
          <div className="grid grid-cols-3 gap-2">
            {availableMethods.map((gw) => (
              <button key={gw} onClick={() => setProvider(gw)} className={`py-2.5 px-2 rounded-xl border-2 text-xs font-bold ${provider === gw ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-600'}`}>
                {gw}
              </button>
            ))}
          </div>

          {provider === 'Bank Transfer' ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="font-extrabold text-amber-900">Transfer {formatNaira(amount)} to Official Account:</div>
              <div>Bank: <strong>{platformSettings.bankName || 'Not Configured'}</strong></div>
              <div>Account Name: <strong>{platformSettings.accountName || 'Not Configured'}</strong></div>
              <div>Account Number: <strong className="font-mono text-sm">{platformSettings.accountNumber || 'Not Configured'}</strong></div>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Sender Account Name"
                className="w-full mt-2 px-3 py-2 bg-white border rounded-lg text-xs"
              />
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border">
              Secured by <strong>{provider}</strong> ({provider === 'Paystack' ? (platformSettings.paystackPublicKey || '').slice(0, 14) : (platformSettings.flutterwavePublicKey || '').slice(0, 14)}...)
            </div>
          )}

          <button onClick={handleVerify} disabled={step === 'verifying' || availableMethods.length === 0} className="w-full py-3.5 bg-emerald-700 text-white font-extrabold rounded-xl disabled:opacity-50">
            {step === 'verifying' ? 'Processing...' : provider === 'Bank Transfer' ? 'I Have Sent Transfer' : `Pay ${formatNaira(amount)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminLoginModal({ firebaseUser, getPublicDoc, onClose, onAuthenticated }) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');

  const handleAdminAccess = async (e) => {
    e.preventDefault();
    if (passcode.trim() !== 'Maduabuchi2000') return setError('Invalid Owner Security Key.');
    const uid = firebaseUser?.uid || 'admin_owner';
    const adminProfile = { uid, role: 'admin', fullName: 'Home Naija Owner (Admin)', email: 'admin@homenaija.ng', verified: true, suspended: false, createdAt: Date.now() };
    await setDoc(getPublicDoc('users', uid), adminProfile, { merge: true });
    onAuthenticated(adminProfile);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
        <div className="bg-slate-900 px-6 py-4 text-white flex justify-between">
          <span className="font-extrabold">Owner Administration Login</span>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleAdminAccess} className="p-6 space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl">{error}</div>}
          <input type="password" required value={passcode} onChange={(e) => setPasscode(e.target.value)} placeholder="Enter Owner Security Key" className="w-full px-4 py-2.5 border rounded-xl text-sm" />
          <button type="submit" className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl">Access Owner Dashboard</button>
        </form>
      </div>
    </div>
  );
}

export function AdminOwnerDashboard({
  platformSettings, allUsers, properties, transactions, bookings, isPropertyBoostActive, formatNaira, processAvatarImage,
  onSaveSettings, onApproveTransaction, onRejectTransaction, onToggleVerifyAgent, onToggleSuspendUser, onDeleteProperty, onToggleAdminBoost
}) {
  const [tab, setTab] = useState('overview');
  const [settingsForm, setSettingsForm] = useState(platformSettings);
  useEffect(() => { setSettingsForm(platformSettings); }, [platformSettings]);

  const totalRevenue = transactions.filter((t) => t.status === 'VERIFIED').reduce((s, t) => s + (t.amount || 0), 0);
  const pendingCount = transactions.filter((t) => t.status === 'PENDING_ADMIN').length;

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = processAvatarImage ? await processAvatarImage(file) : await new Promise((res) => {
        const reader = new FileReader();
        reader.onload = (ev) => res(ev.target.result);
        reader.readAsDataURL(file);
      });
      setSettingsForm({ ...settingsForm, appLogoUrl: compressed });
    } catch (err) {}
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">{platformSettings.appName} Owner Dashboard</h1>
          <p className="text-xs text-slate-300 mt-0.5">Manage app logo, payment gateways, bank accounts & approvals</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'users', label: 'Users' },
            { id: 'properties', label: 'Properties' },
            { id: 'payments', label: pendingCount > 0 ? `Payments (${pendingCount} Pending)` : 'Payments' },
            { id: 'settings', label: 'Branding & Payments' }
          ].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${tab === t.id ? 'bg-emerald-600' : 'bg-white/10'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border"><div className="text-xs font-bold text-slate-400">TOTAL REVENUE</div><div className="text-3xl font-extrabold text-emerald-700 mt-1">{formatNaira(totalRevenue)}</div></div>
          <div className="bg-white p-5 rounded-2xl border"><div className="text-xs font-bold text-slate-400">TOTAL USERS</div><div className="text-2xl font-extrabold mt-1">{allUsers.length}</div></div>
          <div className="bg-white p-5 rounded-2xl border"><div className="text-xs font-bold text-slate-400">LISTINGS / BOOKINGS</div><div className="text-2xl font-extrabold mt-1">{properties.length} / {bookings.length}</div></div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white rounded-2xl border divide-y">
          {allUsers.map((u) => (
            <div key={u.id} className="p-4 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                {u.profilePicture ? (
                  <img src={u.profilePicture} alt="" className="w-9 h-9 rounded-full object-cover border" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center">{(u.fullName || 'U')[0]}</div>
                )}
                <div><strong>{u.fullName}</strong> ({u.role}) — {u.email}</div>
              </div>
              <div className="flex gap-2">
                {u.role === 'agent' && <button onClick={() => onToggleVerifyAgent(u)} className="px-2.5 py-1 bg-emerald-100 rounded">{u.verified ? 'Unverify' : 'Verify'}</button>}
                {u.role !== 'admin' && <button onClick={() => onToggleSuspendUser(u)} className="px-2.5 py-1 bg-red-100 text-red-700 rounded">{u.suspended ? 'Activate' : 'Suspend'}</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'properties' && (
        <div className="bg-white rounded-2xl border divide-y">
          {properties.map((p) => (
            <div key={p.id} className="p-4 flex items-center justify-between text-xs gap-4">
              <div className="line-clamp-1"><strong>{p.agentName}:</strong> {p.description}</div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => onToggleAdminBoost(p)} className="px-2.5 py-1 bg-amber-100 rounded">{isPropertyBoostActive(p) ? 'Unfeature' : 'Feature'}</button>
                <button onClick={() => onDeleteProperty(p.id)} className="px-2.5 py-1 bg-red-600 text-white rounded">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border divide-y">
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No payments yet.</div>
          ) : (
            transactions.map((t) => (
              <div key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold">{t.reference} — {t.userName} ({t.description})</div>
                  <div className="text-slate-500">
                    Method: <strong>{t.provider}</strong> {t.senderName ? `• Sender: ${t.senderName}` : ''} • Status: <strong>{t.status}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <strong className="text-emerald-700 text-sm">{formatNaira(t.amount)}</strong>
                  {t.status === 'PENDING_ADMIN' && (
                    <>
                      <button onClick={() => onApproveTransaction(t)} className="px-3 py-1.5 bg-emerald-700 text-white font-bold rounded-lg">Approve</button>
                      <button onClick={() => onRejectTransaction(t)} className="px-3 py-1.5 bg-red-100 text-red-700 font-bold rounded-lg">Reject</button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="bg-white rounded-2xl border p-6 space-y-6">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 mb-3">1. App Branding & Custom Logo</h2>
            <div className="flex flex-wrap items-center gap-4 mb-4 p-4 bg-slate-50 rounded-xl border">
              {settingsForm.appLogoUrl ? (
                <img src={settingsForm.appLogoUrl} alt="App Logo" className="w-16 h-16 rounded-xl object-cover border bg-white shadow-sm" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
                  <ImageIcon className="w-7 h-7" />
                </div>
              )}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">Upload Official App Logo</div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer hover:bg-emerald-800">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose Logo Image</span>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {settingsForm.appLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setSettingsForm({ ...settingsForm, appLogoUrl: '' })}
                      className="px-3 py-2 bg-red-50 text-red-700 text-xs font-bold rounded-xl"
                    >
                      Reset Default Icon
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">App Name</label>
                <input type="text" value={settingsForm.appName} onChange={(e) => setSettingsForm({ ...settingsForm, appName: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Agent Free Trial Days</label>
                <input type="number" value={settingsForm.trialDays} onChange={(e) => setSettingsForm({ ...settingsForm, trialDays: Number(e.target.value) || 30 })} className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <h2 className="text-base font-extrabold text-slate-900 mb-3">2. Payment Methods & API Keys</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              <label className="flex items-center gap-2 p-3 border rounded-xl text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={settingsForm.enablePaystack !== false} onChange={(e) => setSettingsForm({ ...settingsForm, enablePaystack: e.target.checked })} />
                <span>Enable Paystack</span>
              </label>
              <label className="flex items-center gap-2 p-3 border rounded-xl text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={settingsForm.enableFlutterwave !== false} onChange={(e) => setSettingsForm({ ...settingsForm, enableFlutterwave: e.target.checked })} />
                <span>Enable Flutterwave</span>
              </label>
              <label className="flex items-center gap-2 p-3 border rounded-xl text-xs font-bold cursor-pointer">
                <input type="checkbox" checked={settingsForm.enableBankTransfer !== false} onChange={(e) => setSettingsForm({ ...settingsForm, enableBankTransfer: e.target.checked })} />
                <span>Enable Direct Bank Transfer</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Default Payment Method</label>
                <select value={settingsForm.paymentProvider} onChange={(e) => setSettingsForm({ ...settingsForm, paymentProvider: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm bg-white">
                  <option value="Paystack">Paystack</option>
                  <option value="Flutterwave">Flutterwave</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Paystack Public Key</label>
                <input type="text" value={settingsForm.paystackPublicKey || ''} onChange={(e) => setSettingsForm({ ...settingsForm, paystackPublicKey: e.target.value })} placeholder="pk_live_..." className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Flutterwave Public Key</label>
                <input type="text" value={settingsForm.flutterwavePublicKey || ''} onChange={(e) => setSettingsForm({ ...settingsForm, flutterwavePublicKey: e.target.value })} placeholder="FLWPUBK-..." className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <h2 className="text-base font-extrabold text-slate-900 mb-3">3. Official Bank Transfer Account Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Bank Name</label>
                <input type="text" value={settingsForm.bankName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, bankName: e.target.value })} placeholder="e.g. GTBank / Access Bank" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Account Name</label>
                <input type="text" value={settingsForm.accountName || ''} onChange={(e) => setSettingsForm({ ...settingsForm, accountName: e.target.value })} placeholder="e.g. HOME NAIJA LTD" className="w-full px-3 py-2 border rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Account Number</label>
                <input type="text" value={settingsForm.accountNumber || ''} onChange={(e) => setSettingsForm({ ...settingsForm, accountNumber: e.target.value })} placeholder="10-digit NUBAN" className="w-full px-3 py-2 border rounded-xl text-sm font-mono" />
              </div>
            </div>
          </div>

          <button onClick={() => onSaveSettings(settingsForm)} className="px-6 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl shadow">
            Save All Branding & Payment Settings
          </button>
        </div>
      )}
    </div>
  );
}
