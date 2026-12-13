import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword
} from 'firebase/auth';
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, collection, getDocs
} from 'firebase/firestore';
import {
  Home, Search, PlusCircle, User, ShieldCheck, MessageCircle, Eye,
  CheckCircle2, AlertTriangle, Trash2, Edit3, Zap, MapPin, Image as ImageIcon,
  LogOut, LogIn, X, Phone, Building2, ExternalLink, Lock, Sparkles, Flag, Award,
  Share2, Copy, Camera
} from 'lucide-react';
import { PaymentCheckoutModal, AdminLoginModal, AdminOwnerDashboard } from './AdminAndPayment.jsx';

const firebaseConfig = typeof __firebase_config !== 'undefined'
  ? JSON.parse(__firebase_config)
  : {
      apiKey: "AIzaSyBphHekz8qDt1jhSiFsHIE3dsQTTvIdIaE",
      authDomain: "homenaija-owner-2026.firebaseapp.com",
      projectId: "homenaija-owner-2026",
      storageBucket: "homenaija-owner-2026.firebasestorage.app",
      messagingSenderId: "324359125674",
      appId: "1:324359125674:web:59c1039dbabb24cf222ed3",
      measurementId: "G-5Q3T5N3J87"
    };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'homenaija-owner-2026';

const getPublicCol = (colName) => collection(db, 'artifacts', appId, 'public', 'data', colName);
const getPublicDoc = (colName, docId) => doc(db, 'artifacts', appId, 'public', 'data', colName, docId);

const DEFAULT_SETTINGS = {
  appName: 'HOME NAIJA',
  appLogoUrl: '',
  tagline: 'Nigeria’s Trusted Property & Inspection Marketplace',
  trialDays: 30,
  paymentProvider: 'Paystack',
  enablePaystack: true,
  paystackPublicKey: 'pk_live_homenaija_xxxxxxxxxxxxxxxxxxxx',
  enableFlutterwave: true,
  flutterwavePublicKey: 'FLWPUBK-homenaija-xxxxxxxxxxxxxxxxxxxx',
  enableBankTransfer: true,
  bankName: 'GTBank / Access Bank',
  accountName: 'HOME NAIJA REAL ESTATE LTD',
  accountNumber: '0123456789',
  plans: {
    starter: { id: 'starter', name: 'Starter Plan', monthlyPrice: 5000, yearlyPrice: 50000, listingLimit: 5, canBoost: false, features: ['Up to 5 active property listings', 'Standard search visibility', 'Direct WhatsApp booking'] },
    professional: { id: 'professional', name: 'Professional Plan', monthlyPrice: 15000, yearlyPrice: 150000, listingLimit: 25, canBoost: true, features: ['Up to 25 active property listings', 'Access to Property Boosting', 'Enhanced search placement'] },
    premium: { id: 'premium', name: 'Premium Plan', monthlyPrice: 35000, yearlyPrice: 350000, listingLimit: 9999, canBoost: true, features: ['Unlimited property listings', 'Priority promotional placement', 'Verified Pro Agent badge'] }
  },
  boostOptions: [
    { id: 'boost_3d', label: '3 Days Quick Boost', days: 3, price: 2500 },
    { id: 'boost_7d', label: '7 Days Weekly Spotlight', days: 7, price: 5000 },
    { id: 'boost_30d', label: '30 Days Top Sponsored', days: 30, price: 15000 }
  ]
};

const formatNaira = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount || 0);

const formatNigerianWhatsApp = (rawPhone) => {
  if (!rawPhone) return '';
  let cleaned = rawPhone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) cleaned = '234' + cleaned.slice(1);
  else if (!cleaned.startsWith('234') && cleaned.length === 10) cleaned = '234' + cleaned;
  return cleaned;
};

const buildPropertyShareUrl = (propertyId) => {
  try {
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set('property', propertyId);
    return url.toString();
  } catch (e) {
    return `${window.location.origin}/?property=${propertyId}`;
  }
};

const copyTextToClipboard = (text) => {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try { document.execCommand('copy'); } catch (err) {}
  document.body.removeChild(textarea);
};

const setMetaTag = (name, content, attr = 'name') => {
  let tag = document.querySelector(`meta[${attr}="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
};

const updateGoogleSeoMetadata = (properties, activeProperty = null) => {
  const baseTitle = 'HOME NAIJA — Verified Nigerian Real Estate & Property Inspections';
  const baseDesc = 'Browse verified apartments, duplexes, houses, and land for rent or sale across Nigeria. Book direct inspections on WhatsApp.';
  if (activeProperty) {
    const snippet = (activeProperty.description || '').slice(0, 155);
    document.title = `${snippet.slice(0, 58)}... | HOME NAIJA`;
    setMetaTag('description', snippet);
    setMetaTag('og:title', `${snippet.slice(0, 60)} | HOME NAIJA`, 'property');
    setMetaTag('og:description', snippet, 'property');
    setMetaTag('og:url', buildPropertyShareUrl(activeProperty.id), 'property');
  } else {
    document.title = baseTitle;
    setMetaTag('description', baseDesc);
    setMetaTag('og:title', baseTitle, 'property');
    setMetaTag('og:description', baseDesc, 'property');
  }
  let scriptEl = document.getElementById('homenaija-google-schema');
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = 'homenaija-google-schema';
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }
  const schemaItems = (activeProperty ? [activeProperty] : properties.slice(0, 25)).map((prop, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    item: {
      '@type': 'RealEstateListing',
      name: (prop.description || 'Nigerian Property Listing').slice(0, 80),
      description: prop.description || '',
      url: buildPropertyShareUrl(prop.id)
    }
  }));
  scriptEl.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'HOME NAIJA Verified Nigerian Properties', itemListElement: schemaItems });
};

const buildWhatsAppBookingUrl = (property, liveAgentWhatsApp = '') => {
  const cleanPhone = formatNigerianWhatsApp(liveAgentWhatsApp || property.agentWhatsApp);
  const shortDesc = property.description.length > 180 ? property.description.slice(0, 177) + '...' : property.description;
  const shareLink = buildPropertyShareUrl(property.id);
  const message = `Hello, I found your property on Home Naija and I'm interested in booking an inspection.\n\nProperty Details: ${shortDesc}\nProperty Link: ${shareLink}\n\nThank you.`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
};

const getAgentAccessStatus = (profile, settings) => {
  if (!profile || profile.role !== 'agent') return { isActive: false, statusLabel: 'Client Account', daysLeft: 0, canPost: false, canBoost: false, listingLimit: 0 };
  const now = Date.now();
  if ((profile.subscriptionEndsAt || 0) > now && profile.subscriptionPlan) {
    const planConfig = settings.plans[profile.subscriptionPlan] || settings.plans.starter;
    const daysLeft = Math.max(1, Math.ceil((profile.subscriptionEndsAt - now) / 86400000));
    return { isActive: true, isTrial: false, planId: profile.subscriptionPlan, statusLabel: `${planConfig.name} (${daysLeft}d left)`, daysLeft, canPost: true, canBoost: planConfig.canBoost, listingLimit: planConfig.listingLimit };
  }
  if ((profile.trialEndsAt || 0) > now) {
    const daysLeft = Math.max(1, Math.ceil((profile.trialEndsAt - now) / 86400000));
    return { isActive: true, isTrial: true, planId: 'trial', statusLabel: `Free Trial (${daysLeft} days left)`, daysLeft, canPost: true, canBoost: true, listingLimit: 10 };
  }
  return { isActive: false, isTrial: false, planId: 'expired', statusLabel: 'Subscription Expired', daysLeft: 0, canPost: false, canBoost: false, listingLimit: 0 };
};

const processHighQualityImage = (file, maxDim = 1600, quality = 0.92) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      if (maxDim >= 1600 && file.size <= 700 * 1024) return resolve(dataUrl);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round((height * maxDim) / width); width = maxDim; }
          else { width = Math.round((width * maxDim) / height); height = maxDim; }
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = dataUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const processAvatarImage = (file) => processHighQualityImage(file, 360, 0.85);

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [activeView, setActiveView] = useState('home');
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [editingProperty, setEditingProperty] = useState(null);
  const [properties, setProperties] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [platformSettings, setPlatformSettings] = useState(DEFAULT_SETTINGS);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('');
  const [toast, setToast] = useState(null);
  const [paymentModal, setPaymentModal] = useState(null);
  const [adminLoginModal, setAdminLoginModal] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [hasCheckedUrlParam, setHasCheckedUrlParam] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) await signInWithCustomToken(auth, __initial_auth_token);
        else await signInAnonymously(auth);
      } catch (err) {}
    };
    initAuth();
    return onAuthStateChanged(auth, (user) => setFirebaseUser(user));
  }, []);

  useEffect(() => {
    const settingsRef = getPublicDoc('platform_settings', 'config');
    const unsubSettings = onSnapshot(settingsRef, async (snap) => {
      if (snap.exists()) setPlatformSettings({ ...DEFAULT_SETTINGS, ...snap.data() });
      else { try { await setDoc(settingsRef, DEFAULT_SETTINGS); } catch (e) {} }
    });
    const unsubProps = onSnapshot(getPublicCol('properties'), (snap) => {
      setProperties(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => !p.id.startsWith('seed_')));
    });
    const unsubUsers = onSnapshot(getPublicCol('users'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setAllUsers(list);
      setUserProfile((prev) => {
        if (prev) return list.find((u) => u.uid === prev.uid) || prev;
        return firebaseUser ? list.find((u) => u.uid === firebaseUser.uid) || null : null;
      });
    });
    const unsubTx = onSnapshot(getPublicCol('transactions'), (snap) => {
      setTransactions(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    });
    const unsubBookings = onSnapshot(getPublicCol('bookings'), (snap) => {
      setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    });
    return () => { unsubSettings(); unsubProps(); unsubUsers(); unsubTx(); unsubBookings(); };
  }, [firebaseUser]);

  const enrichedProperties = useMemo(() => {
    const userMap = new Map(allUsers.map((u) => [u.uid, u]));
    return properties.map((prop) => {
      const agent = userMap.get(prop.agentId);
      return {
        ...prop,
        agentName: agent?.fullName || prop.agentName,
        agentWhatsApp: agent?.whatsappNumber || prop.agentWhatsApp,
        agentAvatar: agent?.profilePicture || prop.agentAvatar || ''
      };
    });
  }, [properties, allUsers]);

  useEffect(() => {
    if (hasCheckedUrlParam || enrichedProperties.length === 0) return;
    const sharedPropId = new URLSearchParams(window.location.search).get('property');
    if (sharedPropId) {
      const found = enrichedProperties.find((p) => p.id === sharedPropId);
      if (found) {
        setSelectedProperty(found);
        updateDoc(getPublicDoc('properties', found.id), { views: (found.views || 0) + 1 }).catch(() => {});
      }
    }
    setHasCheckedUrlParam(true);
  }, [enrichedProperties, hasCheckedUrlParam]);

  useEffect(() => { updateGoogleSeoMetadata(enrichedProperties, selectedProperty); }, [enrichedProperties, selectedProperty]);

  const now = Date.now();
  const isPropertyBoostActive = (prop) => Boolean(prop.isBoosted && prop.boostExpiresAt && prop.boostExpiresAt > now);

  const rankedProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    return enrichedProperties
      .filter((prop) => {
        const desc = (prop.description || '').toLowerCase();
        const agent = (prop.agentName || '').toLowerCase();
        if (categoryFilter === 'RENT' && !desc.includes('rent') && !desc.includes('lease')) return false;
        if (categoryFilter === 'SALE' && !desc.includes('sale') && !desc.includes('buy')) return false;
        if (categoryFilter === 'APARTMENT' && !desc.includes('apartment') && !desc.includes('flat') && !desc.includes('bedroom')) return false;
        if (categoryFilter === 'DUPLEX' && !desc.includes('duplex') && !desc.includes('terrace')) return false;
        if (categoryFilter === 'LAND' && !desc.includes('land') && !desc.includes('plot')) return false;
        if (loc && !desc.includes(loc)) return false;
        if (q && !q.split(/\s+/).every((word) => desc.includes(word) || agent.includes(word))) return false;
        return true;
      })
      .sort((a, b) => {
        const aBoost = isPropertyBoostActive(a);
        const bBoost = isPropertyBoostActive(b);
        if (aBoost && !bBoost) return -1;
        if (!aBoost && bBoost) return 1;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }, [enrichedProperties, searchQuery, categoryFilter, locationFilter, now]);

  const sponsoredProperties = useMemo(() => enrichedProperties.filter((p) => isPropertyBoostActive(p)), [enrichedProperties, now]);

  const handleOpenPropertyDetail = async (property) => {
    setSelectedProperty(property);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('property', property.id);
      window.history.replaceState({}, '', url.toString());
    } catch (e) {}
    try { await updateDoc(getPublicDoc('properties', property.id), { views: (property.views || 0) + 1 }); } catch (e) {}
  };

  const handleClosePropertyDetail = () => {
    setSelectedProperty(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('property');
      window.history.replaceState({}, '', url.toString());
    } catch (e) {}
  };

  const handleShareProperty = async (property, e) => {
    if (e) e.stopPropagation();
    const shareUrl = buildPropertyShareUrl(property.id);
    if (navigator.share) {
      try {
        await navigator.share({ title: `${platformSettings.appName} — Verified Property`, text: property.description.slice(0, 120), url: shareUrl });
        return;
      } catch (err) { if (err.name === 'AbortError') return; }
    }
    copyTextToClipboard(shareUrl);
    showToast('Shareable property link copied!');
  };

  const handleBookInspection = (property, e) => {
    if (e) e.stopPropagation();
    const liveAgent = allUsers.find((u) => u.uid === property.agentId);
    const activeWhatsApp = liveAgent?.whatsappNumber || property.agentWhatsApp;
    if (!activeWhatsApp) return showToast('Agent WhatsApp number not linked.', 'error');

    const waUrl = buildWhatsAppBookingUrl(property, activeWhatsApp);
    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!popup) window.location.href = waUrl;

    addDoc(getPublicCol('bookings'), {
      propertyId: property.id, propertyDescription: property.description.slice(0, 140),
      agentId: property.agentId, agentName: liveAgent?.fullName || property.agentName,
      clientId: userProfile?.uid || firebaseUser?.uid || 'guest', clientName: userProfile?.fullName || 'Prospective Client', createdAt: Date.now()
    }).catch(() => {});
    updateDoc(getPublicDoc('properties', property.id), { bookingsCount: (property.bookingsCount || 0) + 1 }).catch(() => {});
  };

  const handleUpdateUserProfile = async (updates) => {
    if (!userProfile) return;
    await updateDoc(getPublicDoc('users', userProfile.uid), updates);
    const nextProfile = { ...userProfile, ...updates };
    setUserProfile(nextProfile);

    if (userProfile.role === 'agent') {
      const myProps = properties.filter((p) => p.agentId === userProfile.uid);
      await Promise.all(
        myProps.map((p) =>
          updateDoc(getPublicDoc('properties', p.id), {
            ...(updates.whatsappNumber ? { agentWhatsApp: updates.whatsappNumber } : {}),
            ...(updates.fullName ? { agentName: updates.fullName } : {}),
            ...(typeof updates.profilePicture === 'string' ? { agentAvatar: updates.profilePicture } : {})
          }).catch(() => {})
        )
      );
    }
    showToast('Profile updated!');
  };

  const agentAccess = getAgentAccessStatus(userProfile, platformSettings);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-white text-sm font-medium ${toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-800'}`}>
          {toast.type === 'error' ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
          <span>{toast.message}</span>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white border-b border-emerald-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button onClick={() => { setActiveView('home'); handleClosePropertyDetail(); }} className="flex items-center gap-2.5 text-left">
            {platformSettings.appLogoUrl ? (
              <img src={platformSettings.appLogoUrl} alt={platformSettings.appName} className="w-10 h-10 rounded-xl object-cover shadow-md border border-emerald-100" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-emerald-700 flex items-center justify-center text-white shadow-md"><Home className="w-5 h-5" /></div>
            )}
            <div>
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-emerald-900 block leading-none">{platformSettings.appName}</span>
              <span className="text-[11px] font-medium text-emerald-600 hidden sm:block">Verified Nigerian Real Estate</span>
            </div>
          </button>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button onClick={() => setActiveView('home')} className={`px-3 py-2 rounded-lg text-sm font-semibold ${activeView === 'home' ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600'}`}>Explore</button>
            {userProfile?.role === 'agent' && (
              <>
                <button onClick={() => { setEditingProperty(null); setActiveView('post-property'); }} className="flex items-center gap-1.5 bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-sm font-semibold">
                  <PlusCircle className="w-4 h-4" /><span>POST</span>
                </button>
                <button onClick={() => setActiveView('agent-dashboard')} className={`px-3 py-2 rounded-lg text-sm font-semibold ${activeView === 'agent-dashboard' ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600'}`}>Agent Hub</button>
              </>
            )}
            {userProfile?.role === 'admin' && (
              <button onClick={() => setActiveView('admin-dashboard')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold bg-amber-100 text-amber-900">
                <ShieldCheck className="w-4 h-4" /><span>Owner Admin</span>
              </button>
            )}
            {!userProfile ? (
              <div className="flex items-center gap-2">
                <button onClick={() => setActiveView('auth')} className="flex items-center gap-1.5 bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                  <LogIn className="w-4 h-4" /><span>Sign In / Register</span>
                </button>
                <button onClick={() => setAdminLoginModal(true)} title="Owner Admin" className="p-2 text-slate-400 hover:text-emerald-700 rounded-lg"><Lock className="w-4 h-4" /></button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <button onClick={() => setProfileModalOpen(true)} title="Edit Profile & Photo" className="flex items-center gap-2 text-left hover:bg-slate-50 p-1 rounded-xl">
                  {userProfile.profilePicture ? (
                    <img src={userProfile.profilePicture} alt="" className="w-8 h-8 rounded-full object-cover border border-emerald-300" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">
                      {(userProfile.fullName || 'U')[0]}
                    </div>
                  )}
                  <div className="hidden md:block">
                    <div className="text-xs font-bold text-slate-800">{userProfile.fullName}</div>
                    <div className="text-[11px] font-medium text-emerald-700">{userProfile.role === 'agent' ? agentAccess.statusLabel : userProfile.role}</div>
                  </div>
                </button>
                <button onClick={() => { setUserProfile(null); setActiveView('home'); showToast('Logged out.'); }} className="p-2 text-slate-500 hover:text-red-600 rounded-lg"><LogOut className="w-4 h-4" /></button>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeDiscoveryView
            platformSettings={platformSettings} rankedProperties={rankedProperties} sponsoredProperties={sponsoredProperties}
            isPropertyBoostActive={isPropertyBoostActive} searchQuery={searchQuery} setSearchQuery={setSearchQuery}
            categoryFilter={categoryFilter} setCategoryFilter={setCategoryFilter} locationFilter={locationFilter} setLocationFilter={setLocationFilter}
            onSelectProperty={handleOpenPropertyDetail} onBookInspection={handleBookInspection} onShareProperty={handleShareProperty}
            onReportProperty={async (p) => { await updateDoc(getPublicDoc('properties', p.id), { reported: true }); showToast('Listing flagged.'); }}
            userProfile={userProfile} onNavigateAuth={() => setActiveView('auth')} onNavigatePost={() => setActiveView('post-property')}
          />
        )}

        {activeView === 'auth' && (
          <AuthRegistrationView
            firebaseUser={firebaseUser} allUsers={allUsers} platformSettings={platformSettings}
            onSuccess={(profile) => { setUserProfile(profile); setActiveView(profile.role === 'agent' ? 'agent-dashboard' : 'home'); showToast(`Welcome, ${profile.fullName}!`); }}
            onCancel={() => setActiveView('home')}
          />
        )}

        {activeView === 'post-property' && userProfile?.role === 'agent' && (
          <SimplePropertyPostView
            userProfile={userProfile} agentAccess={agentAccess} editingProperty={editingProperty}
            agentPropertiesCount={enrichedProperties.filter((p) => p.agentId === userProfile.uid).length}
            onSuccess={(newPropId) => {
              setEditingProperty(null);
              setActiveView('agent-dashboard');
              if (newPropId) { copyTextToClipboard(buildPropertyShareUrl(newPropId)); showToast('Published & shareable link copied!'); }
              else showToast('Property updated!');
            }}
            onUpgradePlan={() => setActiveView('agent-dashboard')}
            onCancel={() => { setEditingProperty(null); setActiveView('agent-dashboard'); }}
          />
        )}

        {activeView === 'agent-dashboard' && userProfile?.role === 'agent' && (
          <AgentDashboardView
            userProfile={userProfile} agentAccess={agentAccess} platformSettings={platformSettings}
            properties={enrichedProperties.filter((p) => p.agentId === userProfile.uid)}
            onNewPost={() => { setEditingProperty(null); setActiveView('post-property'); }}
            onEditPost={(prop) => { setEditingProperty(prop); setActiveView('post-property'); }}
            onSharePost={handleShareProperty}
            onDeletePost={async (propId) => { await deleteDoc(getPublicDoc('properties', propId)); showToast('Deleted.'); }}
            onOpenSubscriptionPayment={(plan, billingCycle) => setPaymentModal({ type: 'subscription', item: plan, billingCycle })}
            onOpenBoostPayment={(property, boostOption) => setPaymentModal({ type: 'boost', item: boostOption, property })}
            onUpdateWhatsApp={(newNumber) => handleUpdateUserProfile({ whatsappNumber: formatNigerianWhatsApp(newNumber) })}
            onUpdateAvatar={(avatarDataUrl) => handleUpdateUserProfile({ profilePicture: avatarDataUrl })}
          />
        )}

        {activeView === 'admin-dashboard' && userProfile?.role === 'admin' && (
          <AdminOwnerDashboard
            platformSettings={platformSettings} allUsers={allUsers} properties={enrichedProperties} transactions={transactions} bookings={bookings}
            isPropertyBoostActive={isPropertyBoostActive} formatNaira={formatNaira} processAvatarImage={processAvatarImage}
            onSaveSettings={async (updated) => { await setDoc(getPublicDoc('platform_settings', 'config'), updated); showToast('Saved!'); }}
            onApproveTransaction={async (tx) => {
              const now = Date.now();
              await updateDoc(getPublicDoc('transactions', tx.id), { status: 'VERIFIED', verifiedAt: now });
              if (tx.type === 'subscription' && tx.planId) {
                const targetUser = allUsers.find((u) => u.uid === tx.userId);
                const newEnd = Math.max(now, targetUser?.subscriptionEndsAt || 0) + (tx.billingCycle === 'monthly' ? 30 : 365) * 86400000;
                await updateDoc(getPublicDoc('users', tx.userId), { subscriptionPlan: tx.planId, subscriptionEndsAt: newEnd });
              } else if (tx.type === 'boost' && tx.propertyId && tx.boostDays) {
                const targetProp = properties.find((p) => p.id === tx.propertyId);
                const newBoostEnd = Math.max(now, targetProp?.boostExpiresAt || 0) + tx.boostDays * 86400000;
                await updateDoc(getPublicDoc('properties', tx.propertyId), { isBoosted: true, boostExpiresAt: newBoostEnd });
              }
              showToast(`Payment ${tx.reference} verified & activated!`);
            }}
            onRejectTransaction={async (tx) => { await updateDoc(getPublicDoc('transactions', tx.id), { status: 'REJECTED' }); showToast(`Rejected.`); }}
            onToggleVerifyAgent={async (a) => { await updateDoc(getPublicDoc('users', a.uid), { verified: !a.verified }); showToast('Updated!'); }}
            onToggleSuspendUser={async (u) => { await updateDoc(getPublicDoc('users', u.uid), { suspended: !u.suspended }); showToast('Updated!'); }}
            onDeleteProperty={async (id) => { await deleteDoc(getPublicDoc('properties', id)); showToast('Removed.'); }}
            onToggleAdminBoost={async (p) => {
              const active = isPropertyBoostActive(p);
              await updateDoc(getPublicDoc('properties', p.id), { isBoosted: !active, boostExpiresAt: !active ? Date.now() + 7 * 86400000 : 0 });
              showToast('Updated!');
            }}
          />
        )}
      </main>

      {selectedProperty && (
        <PropertyDetailModal
          property={selectedProperty} isBoosted={isPropertyBoostActive(selectedProperty)}
          onClose={handleClosePropertyDetail} onBookInspection={(e) => handleBookInspection(selectedProperty, e)}
          onShare={(e) => handleShareProperty(selectedProperty, e)}
          onReport={async () => { await updateDoc(getPublicDoc('properties', selectedProperty.id), { reported: true }); showToast('Flagged.'); }}
        />
      )}

      {profileModalOpen && userProfile && (
        <UserProfileModal
          userProfile={userProfile}
          onClose={() => setProfileModalOpen(false)}
          onSave={async (updates) => { await handleUpdateUserProfile(updates); setProfileModalOpen(false); }}
        />
      )}

      {paymentModal && userProfile && (
        <PaymentCheckoutModal
          modalData={paymentModal} userProfile={userProfile} platformSettings={platformSettings}
          getPublicDoc={getPublicDoc} formatNaira={formatNaira}
          onClose={() => setPaymentModal(null)}
          onPaymentVerified={(msg, updated) => { if (updated) setUserProfile(updated); setPaymentModal(null); showToast(msg); }}
        />
      )}

      {adminLoginModal && (
        <AdminLoginModal
          firebaseUser={firebaseUser} getPublicDoc={getPublicDoc}
          onClose={() => setAdminLoginModal(false)}
          onAuthenticated={(adminProfile) => { setUserProfile(adminProfile); setAdminLoginModal(false); setActiveView('admin-dashboard'); showToast('Authenticated.'); }}
        />
      )}

      <footer className="bg-emerald-950 text-emerald-100 py-8 mt-16 text-center text-xs flex flex-col items-center gap-2">
        {platformSettings.appLogoUrl && (
          <img src={platformSettings.appLogoUrl} alt={platformSettings.appName} className="w-8 h-8 rounded-lg object-cover" />
        )}
        <div>{platformSettings.appName} • Verified Nigerian Real Estate Marketplace • Searchable on Google</div>
      </footer>
    </div>
  );
}

function UserProfileModal({ userProfile, onClose, onSave }) {
  const [fullName, setFullName] = useState(userProfile.fullName || '');
  const [whatsappInput, setWhatsappInput] = useState(userProfile.whatsappNumber || '');
  const [avatar, setAvatar] = useState(userProfile.profilePicture || '');
  const [saving, setSaving] = useState(false);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { setAvatar(await processAvatarImage(file)); } catch (err) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave({
      fullName: fullName.trim() || userProfile.fullName,
      profilePicture: avatar,
      ...(userProfile.role === 'agent' ? { whatsappNumber: formatNigerianWhatsApp(whatsappInput) } : {})
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
        <div className="bg-emerald-900 px-6 py-4 text-white flex justify-between items-center">
          <span className="font-extrabold">My Profile & Picture</span>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex flex-col items-center gap-2">
            <label className="relative cursor-pointer group">
              {avatar ? (
                <img src={avatar} alt="" className="w-24 h-24 rounded-full object-cover border-4 border-emerald-100 shadow" />
              ) : (
                <div className="w-24 h-24 rounded-full bg-emerald-100 text-emerald-800 text-2xl font-extrabold flex items-center justify-center">
                  {(fullName || 'U')[0]}
                </div>
              )}
              <span className="absolute bottom-0 right-0 p-2 bg-emerald-700 text-white rounded-full shadow">
                <Camera className="w-4 h-4" />
              </span>
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
            <span className="text-xs text-slate-500">Tap photo to upload profile picture</span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Full Name / Agency Name</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3.5 py-2.5 border rounded-xl text-sm" />
          </div>

          {userProfile.role === 'agent' && (
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">WhatsApp Inspection Number</label>
              <input type="tel" required value={whatsappInput} onChange={(e) => setWhatsappInput(e.target.value)} className="w-full px-3.5 py-2.5 border border-emerald-400 bg-emerald-50 rounded-xl text-sm" />
            </div>
          )}

          <button type="submit" disabled={saving} className="w-full py-3 bg-emerald-700 text-white font-bold rounded-xl">
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </div>
  );
}

function HomeDiscoveryView({
  platformSettings, rankedProperties, sponsoredProperties, isPropertyBoostActive,
  searchQuery, setSearchQuery, categoryFilter, setCategoryFilter, locationFilter, setLocationFilter,
  onSelectProperty, onBookInspection, onShareProperty, onReportProperty, userProfile, onNavigateAuth, onNavigatePost
}) {
  const categories = [
    { id: 'ALL', label: 'All Properties' }, { id: 'RENT', label: 'For Rent' }, { id: 'SALE', label: 'For Sale' },
    { id: 'APARTMENT', label: 'Apartments' }, { id: 'DUPLEX', label: 'Duplexes' }, { id: 'LAND', label: 'Land' }
  ];
  const popularLocations = ['Lagos', 'Lekki', 'Abuja', 'Port Harcourt', 'Choba', 'Ikeja'];

  return (
    <div>
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-700 text-white py-12 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white/15 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /><span>Direct WhatsApp Inspection Booking</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold mb-4">Find Your Next Home or Land Anywhere in Nigeria</h1>
          <div className="bg-white p-3 rounded-2xl shadow-xl text-slate-900 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search apartment, duplex..." className="w-full pl-11 pr-4 py-3 bg-slate-50 border rounded-xl text-sm" />
            </div>
            <div className="md:col-span-4 relative">
              <MapPin className="w-5 h-5 text-emerald-600 absolute left-3.5 top-3.5" />
              <input type="text" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} placeholder="City or Area..." className="w-full pl-11 pr-4 py-3 bg-slate-50 border rounded-xl text-sm" />
            </div>
            <div className="md:col-span-2"><button className="w-full h-full py-3 bg-emerald-700 text-white font-bold rounded-xl text-sm">Search</button></div>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-4 text-xs">
            {popularLocations.map((loc) => (
              <button key={loc} onClick={() => setLocationFilter(locationFilter === loc ? '' : loc)} className={`px-3 py-1 rounded-full ${locationFilter === loc ? 'bg-amber-400 text-slate-900 font-bold' : 'bg-white/15 text-white'}`}>{loc}</button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b">
          <div className="flex gap-2 overflow-x-auto">
            {categories.map((cat) => (
              <button key={cat.id} onClick={() => setCategoryFilter(cat.id)} className={`px-4 py-2 rounded-full text-sm font-semibold ${categoryFilter === cat.id ? 'bg-emerald-700 text-white' : 'bg-white border text-slate-600'}`}>{cat.label}</button>
            ))}
          </div>
          {!userProfile ? (
            <button onClick={onNavigateAuth} className="text-sm font-bold text-emerald-800 bg-emerald-100 px-4 py-2 rounded-xl">Agents: Start {platformSettings.trialDays}-Day Free Trial</button>
          ) : userProfile.role === 'agent' ? (
            <button onClick={onNavigatePost} className="text-sm font-bold text-white bg-emerald-700 px-4 py-2 rounded-xl">+ Post New Property</button>
          ) : null}
        </div>

        {sponsoredProperties.length > 0 && (
          <section className="mt-8">
            <h2 className="text-xl font-extrabold mb-4 flex items-center gap-2"><Zap className="w-5 h-5 text-amber-500" /> Sponsored Properties</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {sponsoredProperties.map((prop) => (
                <PropertyCard key={`sp_${prop.id}`} property={prop} isBoosted={true} onSelect={() => onSelectProperty(prop)} onBookInspection={(e) => onBookInspection(prop, e)} onShare={(e) => onShareProperty(prop, e)} onReport={() => onReportProperty(prop)} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-8">
          <h2 className="text-xl font-extrabold mb-4">Available Properties ({rankedProperties.length})</h2>
          {rankedProperties.length === 0 ? (
            <div className="bg-white rounded-2xl border p-12 text-center text-sm text-slate-500">No properties found yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {rankedProperties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} isBoosted={isPropertyBoostActive(prop)} onSelect={() => onSelectProperty(prop)} onBookInspection={(e) => onBookInspection(prop, e)} onShare={(e) => onShareProperty(prop, e)} onReport={() => onReportProperty(prop)} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function PropertyCard({ property, isBoosted, onSelect, onBookInspection, onShare, onReport }) {
  const thumbIdx = typeof property.thumbnailIndex === 'number' && property.images?.[property.thumbnailIndex] ? property.thumbnailIndex : 0;
  const mainImage = property.images?.[thumbIdx] || '';

  return (
    <article onClick={onSelect} className={`bg-white rounded-2xl overflow-hidden border cursor-pointer flex flex-col justify-between hover:shadow-xl ${isBoosted ? 'border-amber-400 shadow-md' : 'border-slate-200'}`}>
      <div>
        <div className="relative h-56 bg-slate-900 flex items-center justify-center">
          {mainImage ? <img src={mainImage} alt={property.description.slice(0, 60)} className="w-full h-full object-cover" /> : property.videoUrl ? <video src={property.videoUrl} muted playsInline className="w-full h-full object-cover" /> : <Building2 className="w-8 h-8 text-slate-400" />}
          {isBoosted && <span className="absolute top-3 left-3 bg-amber-500 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full">SPONSORED</span>}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button onClick={onShare} title="Copy Shareable Link" className="p-1.5 bg-white/90 hover:bg-white rounded-full text-emerald-800 shadow-sm"><Share2 className="w-3.5 h-3.5" /></button>
            <button onClick={(e) => { e.stopPropagation(); onReport(); }} title="Report Listing" className="p-1.5 bg-white/90 hover:bg-white rounded-full text-slate-600 hover:text-red-600 shadow-sm"><Flag className="w-3.5 h-3.5" /></button>
          </div>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span className="font-semibold text-emerald-800 flex items-center gap-1.5">
              {property.agentAvatar ? (
                <img src={property.agentAvatar} alt="" className="w-5 h-5 rounded-full object-cover border border-emerald-200" />
              ) : (
                <User className="w-3.5 h-3.5" />
              )}
              <span>{property.agentName}</span>
            </span>
            <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {property.views || 0}</span>
          </div>
          <p className="text-slate-800 text-sm line-clamp-3 font-medium">{property.description}</p>
        </div>
      </div>
      <div className="px-5 pb-5 pt-2 flex gap-2">
        <a
          href={buildWhatsAppBookingUrl(property)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onBookInspection}
          className="flex-1 flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm py-3 rounded-xl"
        >
          <MessageCircle className="w-4 h-4" /><span>Book Inspection</span>
        </a>
        <button onClick={onShare} title="Share Link" className="px-3 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs rounded-xl flex items-center gap-1"><Share2 className="w-4 h-4" /></button>
        <a href={buildPropertyShareUrl(property.id)} onClick={(e) => { e.preventDefault(); onSelect(); }} className="px-3.5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center">Details</a>
      </div>
    </article>
  );
}

function PropertyDetailModal({ property, isBoosted, onClose, onBookInspection, onShare, onReport }) {
  const [activeImgIdx, setActiveImgIdx] = useState(typeof property.thumbnailIndex === 'number' ? property.thumbnailIndex : 0);
  const images = property.images || [];
  const shareUrl = buildPropertyShareUrl(property.id);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <span className="text-sm font-bold">{isBoosted ? 'SPONSORED • ' : ''}Property Details</span>
          <div className="flex items-center gap-2">
            <button onClick={onShare} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-lg"><Share2 className="w-3.5 h-3.5" /><span>Share Link</span></button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto space-y-5">
          {images.length > 0 && (
            <div>
              <div className="h-72 bg-slate-900 rounded-xl overflow-hidden"><img src={images[activeImgIdx]} alt="" className="w-full h-full object-contain" /></div>
              {images.length > 1 && (
                <div className="flex gap-2 mt-2 overflow-x-auto">
                  {images.map((img, idx) => (
                    <button key={idx} onClick={() => setActiveImgIdx(idx)} className={`w-16 h-14 rounded-lg overflow-hidden border-2 ${activeImgIdx === idx ? 'border-emerald-600' : 'border-transparent'}`}><img src={img} alt="" className="w-full h-full object-cover" /></button>
                  ))}
                </div>
              )}
            </div>
          )}
          {property.videoUrl && <video src={property.videoUrl} controls playsInline className="w-full max-h-80 bg-black rounded-xl" />}
          <p className="text-slate-800 text-sm whitespace-pre-line bg-slate-50 p-4 rounded-xl border">{property.description}</p>
          <div className="bg-slate-100 p-3 rounded-xl flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-slate-600 font-mono">{shareUrl}</span>
            <button onClick={onShare} className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 bg-white border rounded-lg font-bold text-emerald-800"><Copy className="w-3.5 h-3.5" /><span>Copy Link</span></button>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {property.agentAvatar ? (
                <img src={property.agentAvatar} alt="" className="w-12 h-12 rounded-full object-cover border-2 border-emerald-600" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-emerald-700 text-white font-extrabold flex items-center justify-center">
                  {(property.agentName || 'A')[0]}
                </div>
              )}
              <div>
                <div className="text-lg font-extrabold text-emerald-950">{property.agentName}</div>
                <div className="text-xs text-emerald-800 flex items-center gap-1"><Phone className="w-3.5 h-3.5" />+{formatNigerianWhatsApp(property.agentWhatsApp)}</div>
              </div>
            </div>
            <a
              href={buildWhatsAppBookingUrl(property)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onBookInspection}
              className="flex items-center justify-center gap-2 bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl"
            >
              <MessageCircle className="w-5 h-5" /><span>Book on WhatsApp</span><ExternalLink className="w-4 h-4" />
            </a>
          </div>
          <div className="flex justify-between text-xs text-slate-400">
            <span>Views: {property.views || 0}</span>
            <button onClick={onReport} className="text-red-500">Report Listing</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuthRegistrationView({ firebaseUser, allUsers, platformSettings, onSuccess, onCancel }) {
  const [mode, setMode] = useState('register');
  const [accountType, setAccountType] = useState('agent');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { setProfilePicture(await processAvatarImage(file)); } catch (err) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === 'register') {
        if (!fullName.trim() || !normalizedEmail || !password.trim()) throw new Error('Please fill in all required fields.');
        if (accountType === 'agent' && (!phoneNumber.trim() || !whatsappNumber.trim())) throw new Error('Agents must enter Phone and WhatsApp numbers.');
        if (allUsers.find((u) => (u.email || '').toLowerCase() === normalizedEmail)) throw new Error('Account already exists. Please sign in.');
        let uid = `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        try {
          const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
          uid = cred.user.uid;
        } catch (authErr) {
          if (authErr.code === 'auth/email-already-in-use') throw new Error('Email already in use. Please sign in.');
          if (authErr.code !== 'auth/operation-not-allowed' && authErr.code !== 'auth/admin-restricted-operation') throw authErr;
        }
        const now = Date.now();
        const profileData = {
          uid, authSessionUid: auth.currentUser?.uid || firebaseUser?.uid || uid, role: accountType,
          fullName: fullName.trim(), email: normalizedEmail, passwordHash: btoa(password),
          phoneNumber: phoneNumber.trim(), whatsappNumber: accountType === 'agent' ? formatNigerianWhatsApp(whatsappNumber) : '',
          profilePicture,
          verified: false, suspended: false, createdAt: now,
          trialEndsAt: accountType === 'agent' ? now + (platformSettings.trialDays || 30) * 86400000 : 0,
          subscriptionPlan: null, subscriptionEndsAt: 0
        };
        await setDoc(getPublicDoc('users', uid), profileData);
        onSuccess(profileData);
      } else {
        let profile = null;
        try {
          const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
          const snap = await getDoc(getPublicDoc('users', cred.user.uid));
          if (snap.exists()) profile = snap.data();
        } catch (authErr) {
          if (!['auth/operation-not-allowed', 'auth/admin-restricted-operation', 'auth/invalid-credential', 'auth/user-not-found'].includes(authErr.code)) throw authErr;
        }
        if (!profile) {
          const snapAll = await getDocs(getPublicCol('users'));
          const matched = snapAll.docs.map((d) => ({ id: d.id, ...d.data() })).find((u) => (u.email || '').toLowerCase() === normalizedEmail);
          if (!matched) throw new Error('No account found with this email.');
          if (matched.passwordHash && matched.passwordHash !== btoa(password)) throw new Error('Incorrect password.');
          profile = matched;
        }
        if (profile.suspended) throw new Error('Account suspended.');
        onSuccess(profile);
      }
    } catch (err) {
      setError((err.message || 'Authentication failed').replace('Firebase:', '').trim());
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl shadow-xl border overflow-hidden">
        <div className="bg-emerald-800 px-6 py-6 text-white"><h2 className="text-2xl font-extrabold">{mode === 'register' ? 'Create Account' : 'Sign In'}</h2></div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl">{error}</div>}
          {mode === 'register' && (
            <>
              <div className="flex flex-col items-center gap-1.5 pb-1">
                <label className="relative cursor-pointer">
                  {profilePicture ? (
                    <img src={profilePicture} alt="" className="w-20 h-20 rounded-full object-cover border-2 border-emerald-600 shadow" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-emerald-50 border-2 border-dashed border-emerald-400 text-emerald-700 flex flex-col items-center justify-center text-[10px] font-bold">
                      <Camera className="w-5 h-5 mb-0.5" />
                      <span>Photo</span>
                    </div>
                  )}
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
                <span className="text-[11px] text-slate-500">Upload Profile Picture (Optional)</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setAccountType('agent')} className={`p-3 rounded-xl border-2 text-left ${accountType === 'agent' ? 'border-emerald-700 bg-emerald-50' : 'border-slate-200'}`}>
                  <div className="font-bold text-sm">Property Agent</div><div className="text-[11px] text-slate-500">Post & get WhatsApp leads</div>
                </button>
                <button type="button" onClick={() => setAccountType('client')} className={`p-3 rounded-xl border-2 text-left ${accountType === 'client' ? 'border-emerald-700 bg-emerald-50' : 'border-slate-200'}`}>
                  <div className="font-bold text-sm">Property Seeker</div><div className="text-[11px] text-slate-500">Browse & book inspections</div>
                </button>
              </div>
            </>
          )}
          {mode === 'register' && <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name / Agency Name" className="w-full px-4 py-2.5 border rounded-xl text-sm" />}
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="w-full px-4 py-2.5 border rounded-xl text-sm" />
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 chars)" className="w-full px-4 py-2.5 border rounded-xl text-sm" />
          {mode === 'register' && (
            <>
              <input type="tel" required={accountType === 'agent'} value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="Phone Number (e.g. 08012345678)" className="w-full px-4 py-2.5 border rounded-xl text-sm" />
              {accountType === 'agent' && <input type="tel" required value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} placeholder="WhatsApp Number (e.g. 08012345678)" className="w-full px-4 py-2.5 border border-emerald-400 bg-emerald-50 rounded-xl text-sm" />}
            </>
          )}
          <button type="submit" disabled={loading} className="w-full py-3 bg-emerald-700 text-white font-bold rounded-xl">{loading ? 'Processing...' : mode === 'register' ? 'Register Account' : 'Sign In'}</button>
          <div className="flex justify-between pt-2 text-xs">
            <button type="button" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); }} className="text-emerald-700 font-bold">{mode === 'register' ? 'Already have an account? Sign In' : 'Need an account? Register'}</button>
            <button type="button" onClick={onCancel} className="text-slate-500">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SimplePropertyPostView({ userProfile, agentAccess, editingProperty, agentPropertiesCount, onSuccess, onUpgradePlan, onCancel }) {
  const [images, setImages] = useState(editingProperty?.images || []);
  const [thumbnailIndex, setThumbnailIndex] = useState(typeof editingProperty?.thumbnailIndex === 'number' ? editingProperty.thumbnailIndex : 0);
  const [videoUrl, setVideoUrl] = useState(editingProperty?.videoUrl || '');
  const [description, setDescription] = useState(editingProperty?.description || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isRestricted = !editingProperty && (!agentAccess.isActive || agentPropertiesCount >= agentAccess.listingLimit);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const processed = await Promise.all(files.slice(0, 5).map((f) => processHighQualityImage(f)));
      setImages((prev) => [...prev, ...processed].slice(0, 6));
    } catch (err) { setError('Could not process images.'); }
  };

  const handleVideoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size <= 900 * 1024) {
      const reader = new FileReader();
      reader.onload = (ev) => setVideoUrl(ev.target.result);
      reader.readAsDataURL(file);
    } else setVideoUrl(URL.createObjectURL(file));
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (isRestricted) return;
    if (!description.trim()) return setError('Please write a property description.');
    if (!images.length && !videoUrl) return setError('Please upload at least one photo or video.');
    setSubmitting(true);
    const safeThumbIdx = images[thumbnailIndex] ? thumbnailIndex : 0;
    try {
      if (editingProperty) {
        await updateDoc(getPublicDoc('properties', editingProperty.id), {
          images, thumbnailIndex: safeThumbIdx, videoUrl, description: description.trim(),
          agentWhatsApp: userProfile.whatsappNumber, agentAvatar: userProfile.profilePicture || ''
        });
        onSuccess(null);
      } else {
        const docRef = await addDoc(getPublicCol('properties'), {
          agentId: userProfile.uid, agentName: userProfile.fullName, agentWhatsApp: userProfile.whatsappNumber,
          agentAvatar: userProfile.profilePicture || '',
          agentVerified: Boolean(userProfile.verified), images, thumbnailIndex: safeThumbIdx, videoUrl,
          description: description.trim(), isBoosted: false, boostExpiresAt: 0, views: 0, bookingsCount: 0, reported: false, createdAt: Date.now()
        });
        onSuccess(docRef.id);
      }
    } catch (err) { setError('Failed to publish property.'); } finally { setSubmitting(false); }
  };

  if (isRestricted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center bg-white rounded-2xl border my-8 p-8">
        <h2 className="text-xl font-extrabold mb-3">Upgrade Plan to Post More Properties</h2>
        <button onClick={onUpgradePlan} className="px-6 py-3 bg-emerald-700 text-white font-bold rounded-xl">View Plans</button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl shadow-lg border overflow-hidden">
        <div className="bg-emerald-800 px-6 py-5 text-white flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{editingProperty ? 'Edit Property' : 'Post a Property'}</h2>
          <button onClick={onCancel}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handlePublish} className="p-6 space-y-5">
          {error && <div className="p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl">{error}</div>}
          <div>
            <label className="block text-sm font-extrabold mb-2">1. Upload Images</label>
            <label className="flex flex-col items-center border-2 border-dashed border-emerald-300 bg-emerald-50/50 rounded-xl p-6 cursor-pointer">
              <ImageIcon className="w-8 h-8 text-emerald-700 mb-2" />
              <span className="text-sm font-bold text-emerald-900">Select property photos</span>
              <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
            </label>
            {images.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mt-3">
                {images.map((src, i) => (
                  <div key={i} onClick={() => setThumbnailIndex(i)} className={`relative h-24 rounded-xl overflow-hidden border-2 cursor-pointer ${thumbnailIndex === i ? 'border-emerald-600' : 'border-slate-200'}`}>
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    {thumbnailIndex === i && <span className="absolute bottom-1 left-1 bg-emerald-700 text-white text-[10px] font-bold px-2 py-0.5 rounded">Cover</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-extrabold mb-2">2. Upload Video (Optional)</label>
            <input type="file" accept="video/*" onChange={handleVideoUpload} className="text-sm" />
          </div>
          <div>
            <label className="block text-sm font-extrabold mb-2">3. Property Description *</label>
            <textarea rows={5} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Include property type, location, and price/rent..." className="w-full p-4 border rounded-xl text-sm" />
          </div>
          <button type="submit" disabled={submitting} className="w-full py-4 bg-emerald-700 text-white font-extrabold rounded-xl shadow-lg">{submitting ? 'Publishing...' : '4. Publish Post'}</button>
        </form>
      </div>
    </div>
  );
}

function AgentDashboardView({
  userProfile, agentAccess, platformSettings, properties,
  onNewPost, onEditPost, onSharePost, onDeletePost, onOpenSubscriptionPayment, onOpenBoostPayment, onUpdateWhatsApp, onUpdateAvatar
}) {
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [selectedBoostPropId, setSelectedBoostPropId] = useState(properties[0]?.id || '');
  const [selectedBoostOptionId, setSelectedBoostOptionId] = useState(platformSettings.boostOptions[0]?.id || '');
  const [whatsappInput, setWhatsappInput] = useState(userProfile.whatsappNumber || '');

  useEffect(() => { setWhatsappInput(userProfile.whatsappNumber || ''); }, [userProfile.whatsappNumber]);
  useEffect(() => { if (!selectedBoostPropId && properties.length > 0) setSelectedBoostPropId(properties[0].id); }, [properties, selectedBoostPropId]);

  const totalViews = properties.reduce((sum, p) => sum + (p.views || 0), 0);
  const totalInteractions = properties.reduce((sum, p) => sum + (p.bookingsCount || 0), 0);
  const plansList = Object.values(platformSettings.plans || DEFAULT_SETTINGS.plans);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { await onUpdateAvatar(await processAvatarImage(file)); } catch (err) {}
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-gradient-to-r from-emerald-900 to-emerald-700 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4">
          <label className="relative cursor-pointer shrink-0">
            {userProfile.profilePicture ? (
              <img src={userProfile.profilePicture} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-white shadow" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-white/20 text-white text-xl font-extrabold flex items-center justify-center">
                {(userProfile.fullName || 'A')[0]}
              </div>
            )}
            <span className="absolute bottom-0 right-0 p-1.5 bg-amber-400 text-slate-900 rounded-full shadow">
              <Camera className="w-3.5 h-3.5" />
            </span>
            <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
          </label>
          <div>
            <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1 rounded-full text-xs font-bold mb-1.5"><Award className="w-4 h-4 text-amber-300" /><span>{agentAccess.statusLabel}</span></div>
            <h1 className="text-2xl font-extrabold">Welcome, {userProfile.fullName}</h1>
          </div>
        </div>
        <button onClick={onNewPost} className="flex items-center justify-center gap-2 bg-white text-emerald-900 font-extrabold px-6 py-3.5 rounded-xl shadow"><PlusCircle className="w-5 h-5" /><span>POST PROPERTY</span></button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border"><div className="text-xs font-bold text-slate-400">PROPERTIES</div><div className="text-2xl font-extrabold mt-1">{properties.length}</div></div>
        <div className="bg-white p-5 rounded-2xl border"><div className="text-xs font-bold text-slate-400">VIEWS</div><div className="text-2xl font-extrabold mt-1">{totalViews}</div></div>
        <div className="bg-white p-5 rounded-2xl border"><div className="text-xs font-bold text-slate-400">WHATSAPP LEADS</div><div className="text-2xl font-extrabold text-emerald-700 mt-1">{totalInteractions}</div></div>
      </div>

      <div className="bg-white p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-extrabold">WhatsApp Inspection Booking Number</div>
          <div className="text-xs text-slate-500">Clients clicking "Book Inspection" are taken straight to this number</div>
        </div>
        <div className="flex gap-2">
          <input type="tel" value={whatsappInput} onChange={(e) => setWhatsappInput(e.target.value)} className="px-3.5 py-2 border rounded-xl text-sm" />
          <button onClick={() => onUpdateWhatsApp(whatsappInput)} className="px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl">Update</button>
        </div>
      </div>

      {agentAccess.canBoost && properties.length > 0 && (
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2"><Zap className="w-5 h-5 text-amber-500" /> Boost a Property</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select value={selectedBoostPropId} onChange={(e) => setSelectedBoostPropId(e.target.value)} className="px-3.5 py-2.5 bg-white border rounded-xl text-sm">
              {properties.map((p) => <option key={p.id} value={p.id}>{p.description.slice(0, 50)}...</option>)}
            </select>
            <select value={selectedBoostOptionId} onChange={(e) => setSelectedBoostOptionId(e.target.value)} className="px-3.5 py-2.5 bg-white border rounded-xl text-sm">
              {platformSettings.boostOptions.map((opt) => <option key={opt.id} value={opt.id}>{opt.label} — {formatNaira(opt.price)}</option>)}
            </select>
            <button onClick={() => {
              const prop = properties.find((p) => p.id === selectedBoostPropId);
              const opt = platformSettings.boostOptions.find((o) => o.id === selectedBoostOptionId);
              if (prop && opt) onOpenBoostPayment(prop, opt);
            }} className="py-2.5 px-5 bg-amber-500 text-white font-extrabold text-sm rounded-xl">Boost Now</button>
          </div>
        </section>
      )}

      <section className="bg-white rounded-2xl border overflow-hidden">
        <div className="px-6 py-4 border-b font-extrabold">My Listings ({properties.length})</div>
        <div className="divide-y">
          {properties.map((prop) => (
            <div key={prop.id} className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-medium line-clamp-2">{prop.description}</div>
                <div className="text-[11px] text-emerald-700 font-mono truncate max-w-md">{buildPropertyShareUrl(prop.id)}</div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={(e) => onSharePost(prop, e)} className="px-3 py-1.5 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-lg flex items-center gap-1"><Share2 className="w-3.5 h-3.5" /><span>Share</span></button>
                <button onClick={() => onEditPost(prop)} className="p-2 text-slate-600"><Edit3 className="w-4 h-4" /></button>
                <button onClick={() => onDeletePost(prop.id)} className="p-2 text-red-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Subscription Plans</h2>
          <div className="bg-slate-200 p-1 rounded-xl">
            <button onClick={() => setBillingCycle('monthly')} className={`px-3 py-1 rounded-lg text-xs font-bold ${billingCycle === 'monthly' ? 'bg-white' : ''}`}>Monthly</button>
            <button onClick={() => setBillingCycle('yearly')} className={`px-3 py-1 rounded-lg text-xs font-bold ${billingCycle === 'yearly' ? 'bg-white' : ''}`}>Yearly</button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plansList.map((plan) => {
            const price = billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice;
            return (
              <div key={plan.id} className="bg-white rounded-2xl p-6 border flex flex-col justify-between">
                <div>
                  <h3 className="text-lg font-extrabold">{plan.name}</h3>
                  <div className="text-2xl font-extrabold text-emerald-800 my-3">{formatNaira(price)}</div>
                  <ul className="space-y-2 text-xs text-slate-600 mb-6">{plan.features.map((f, i) => <li key={i}>• {f}</li>)}</ul>
                </div>
                <button onClick={() => onOpenSubscriptionPayment(plan, billingCycle)} className="w-full py-3 bg-emerald-700 text-white rounded-xl font-bold text-sm">Subscribe</button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
