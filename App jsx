import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  getDocs
} from 'firebase/firestore';
import {
  Home,
  Search,
  PlusCircle,
  User,
  ShieldCheck,
  MessageCircle,
  Eye,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Edit3,
  Zap,
  MapPin,
  Video,
  Image as ImageIcon,
  LogOut,
  LogIn,
  X,
  Phone,
  Building2,
  ExternalLink,
  RefreshCw,
  Lock,
  Sparkles,
  Flag,
  Award
} from 'lucide-react';

// ============================================================================
// 1. FIREBASE CONFIGURATION & INITIALIZATION
// ============================================================================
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

// Firestore collection & document helpers
const getPublicCol = (colName) => collection(db, 'artifacts', appId, 'public', 'data', colName);
const getPublicDoc = (colName, docId) => doc(db, 'artifacts', appId, 'public', 'data', colName, docId);

// ============================================================================
// 2. DEFAULT PLATFORM CONFIGURATION
// ============================================================================
const DEFAULT_SETTINGS = {
  appName: 'HOME NAIJA',
  tagline: 'Nigeria’s Trusted Property & Inspection Marketplace',
  trialDays: 30,
  paymentProvider: 'Paystack',
  paystackPublicKey: 'pk_live_homenaija_xxxxxxxxxxxxxxxxxxxx',
  flutterwavePublicKey: 'FLWPUBK-homenaija-xxxxxxxxxxxxxxxxxxxx',
  plans: {
    starter: {
      id: 'starter',
      name: 'Starter Plan',
      monthlyPrice: 5000,
      yearlyPrice: 50000,
      listingLimit: 5,
      canBoost: false,
      priority: 1,
      features: [
        'Up to 5 active property listings',
        'Standard search visibility',
        'Direct WhatsApp booking integration',
        'Basic view & interaction stats'
      ]
    },
    professional: {
      id: 'professional',
      name: 'Professional Plan',
      monthlyPrice: 15000,
      yearlyPrice: 150000,
      listingLimit: 25,
      canBoost: true,
      priority: 2,
      features: [
        'Up to 25 active property listings',
        'Access to Property Boosting',
        'Enhanced search placement',
        'Detailed booking & view analytics'
      ]
    },
    premium: {
      id: 'premium',
      name: 'Premium Plan',
      monthlyPrice: 35000,
      yearlyPrice: 350000,
      listingLimit: 9999,
      canBoost: true,
      priority: 3,
      features: [
        'Unlimited property listings',
        'Priority promotional placement',
        'Verified Pro Agent badge',
        'Full performance analytics & boosts'
      ]
    }
  },
  boostOptions: [
    { id: 'boost_3d', label: '3 Days Quick Boost', days: 3, price: 2500 },
    { id: 'boost_7d', label: '7 Days Weekly Spotlight', days: 7, price: 5000 },
    { id: 'boost_30d', label: '30 Days Top Sponsored', days: 30, price: 15000 }
  ]
};

// ============================================================================
// 3. HELPER UTILITIES (WHATSAPP FORMATTING, SUBSCRIPTION CHECKS, CURRENCY)
// ============================================================================
const formatNaira = (amount) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0
  }).format(amount || 0);
};

// Normalize Nigerian phone numbers to international 234 format for WhatsApp
const formatNigerianWhatsApp = (rawPhone) => {
  if (!rawPhone) return '';
  let cleaned = rawPhone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '234' + cleaned.slice(1);
  } else if (!cleaned.startsWith('234') && cleaned.length === 10) {
    cleaned = '234' + cleaned;
  }
  return cleaned;
};

// Build dynamic WhatsApp click-to-chat URL linked strictly to the agent
const buildWhatsAppBookingUrl = (property) => {
  const cleanPhone = formatNigerianWhatsApp(property.agentWhatsApp);
  const shortDesc = property.description.length > 220
    ? property.description.slice(0, 217) + '...'
    : property.description;

  const message = `Hello, I found your property on Home Naija and I'm interested in booking an inspection.\n\nProperty Details: ${shortDesc}\n\nI would like to know more about this property and arrange an inspection.\n\nThank you.`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
};

// Evaluate Agent Subscription & Trial Status
const getAgentAccessStatus = (profile, settings) => {
  if (!profile || profile.role !== 'agent') {
    return { isActive: false, statusLabel: 'Client Account', daysLeft: 0, canPost: false, canBoost: false, listingLimit: 0 };
  }

  const now = Date.now();
  const trialEnd = profile.trialEndsAt || 0;
  const subEnd = profile.subscriptionEndsAt || 0;

  if (subEnd > now && profile.subscriptionPlan) {
    const planConfig = settings.plans[profile.subscriptionPlan] || settings.plans.starter;
    const daysLeft = Math.max(1, Math.ceil((subEnd - now) / (1000 * 60 * 60 * 24)));
    return {
      isActive: true,
      isTrial: false,
      planId: profile.subscriptionPlan,
      statusLabel: `${planConfig.name} (${daysLeft}d left)`,
      daysLeft,
      canPost: true,
      canBoost: planConfig.canBoost,
      listingLimit: planConfig.listingLimit
    };
  }

  if (trialEnd > now) {
    const daysLeft = Math.max(1, Math.ceil((trialEnd - now) / (1000 * 60 * 60 * 24)));
    return {
      isActive: true,
      isTrial: true,
      planId: 'trial',
      statusLabel: `Free Trial (${daysLeft} days left)`,
      daysLeft,
      canPost: true,
      canBoost: true,
      listingLimit: 10
    };
  }

  return {
    isActive: false,
    isTrial: false,
    planId: 'expired',
    statusLabel: 'Subscription Expired',
    daysLeft: 0,
    canPost: false,
    canBoost: false,
    listingLimit: 0
  };
};

// Compress image gracefully using HTML5 Canvas only if it exceeds Firestore 1MB document limit
const processHighQualityImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      if (file.size <= 700 * 1024) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1600;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.onerror = reject;
      img.src = dataUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// ============================================================================
// 4. MAIN APPLICATION COMPONENT
// ============================================================================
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

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // STEP A: INITIALIZE FIREBASE AUTH
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });
    return () => unsubscribe();
  }, []);

  // STEP B: REAL-TIME FIRESTORE LISTENERS
  useEffect(() => {
    if (!firebaseUser) return;

    const settingsRef = getPublicDoc('platform_settings', 'config');
    const unsubSettings = onSnapshot(
      settingsRef,
      async (snap) => {
        if (snap.exists()) {
          setPlatformSettings({ ...DEFAULT_SETTINGS, ...snap.data() });
        } else {
          try {
            await setDoc(settingsRef, DEFAULT_SETTINGS);
          } catch (e) {
            console.error('Settings seed skipped:', e);
          }
        }
      },
      (err) => console.error('Settings sync error:', err)
    );

    const propsRef = getPublicCol('properties');
    const unsubProps = onSnapshot(
      propsRef,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => !p.id.startsWith('seed_'));
        setProperties(list);
      },
      (err) => console.error('Properties sync error:', err)
    );

    const usersRef = getPublicCol('users');
    const unsubUsers = onSnapshot(
      usersRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAllUsers(list);
        const current = list.find((u) => u.uid === firebaseUser.uid);
        if (current) {
          setUserProfile(current);
        }
      },
      (err) => console.error('Users sync error:', err)
    );

    const txRef = getPublicCol('transactions');
    const unsubTx = onSnapshot(
      txRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTransactions(list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      },
      (err) => console.error('Transactions sync error:', err)
    );

    const bookingsRef = getPublicCol('bookings');
    const unsubBookings = onSnapshot(
      bookingsRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setBookings(list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      },
      (err) => console.error('Bookings sync error:', err)
    );

    return () => {
      unsubSettings();
      unsubProps();
      unsubUsers();
      unsubTx();
      unsubBookings();
    };
  }, [firebaseUser]);

  // STEP C: BOOSTED POST RANKING & SEARCH FILTER ENGINE
  const now = Date.now();

  const isPropertyBoostActive = (prop) => {
    return Boolean(prop.isBoosted && prop.boostExpiresAt && prop.boostExpiresAt > now);
  };

  const rankedProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    const filtered = properties.filter((prop) => {
      const desc = (prop.description || '').toLowerCase();
      const agent = (prop.agentName || '').toLowerCase();

      if (categoryFilter === 'RENT' && !desc.includes('rent') && !desc.includes('lease') && !desc.includes('let')) {
        return false;
      }
      if (categoryFilter === 'SALE' && !desc.includes('sale') && !desc.includes('buy') && !desc.includes('selling')) {
        return false;
      }
      if (categoryFilter === 'APARTMENT' && !desc.includes('apartment') && !desc.includes('flat') && !desc.includes('bedroom')) {
        return false;
      }
      if (categoryFilter === 'DUPLEX' && !desc.includes('duplex') && !desc.includes('terrace') && !desc.includes('detached')) {
        return false;
      }
      if (categoryFilter === 'LAND' && !desc.includes('land') && !desc.includes('plot') && !desc.includes('acre')) {
        return false;
      }

      if (loc && !desc.includes(loc)) {
        return false;
      }

      if (q) {
        const words = q.split(/\s+/);
        const matchesAllWords = words.every((word) => desc.includes(word) || agent.includes(word));
        if (!matchesAllWords) return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      const aBoost = isPropertyBoostActive(a);
      const bBoost = isPropertyBoostActive(b);
      if (aBoost && !bBoost) return -1;
      if (!aBoost && bBoost) return 1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [properties, searchQuery, categoryFilter, locationFilter, now]);

  const sponsoredProperties = useMemo(() => {
    return properties
      .filter((p) => isPropertyBoostActive(p))
      .sort((a, b) => (b.boostExpiresAt || 0) - (a.boostExpiresAt || 0));
  }, [properties, now]);

  // STEP D: CORE BUSINESS LOGIC HANDLERS
  const handleOpenPropertyDetail = async (property) => {
    setSelectedProperty(property);
    try {
      await updateDoc(getPublicDoc('properties', property.id), {
        views: (property.views || 0) + 1
      });
    } catch (e) {
      console.error('View increment failed:', e);
    }
  };

  const handleBookInspection = async (property, e) => {
    if (e) e.stopPropagation();

    if (!property.agentWhatsApp) {
      showToast('This agent has not linked a valid WhatsApp number yet.', 'error');
      return;
    }

    try {
      await addDoc(getPublicCol('bookings'), {
        propertyId: property.id,
        propertyDescription: property.description.slice(0, 140),
        agentId: property.agentId,
        agentName: property.agentName,
        clientId: userProfile?.uid || firebaseUser?.uid || 'guest',
        clientName: userProfile?.fullName || 'Prospective Client',
        createdAt: Date.now()
      });

      await updateDoc(getPublicDoc('properties', property.id), {
        bookingsCount: (property.bookingsCount || 0) + 1
      });
    } catch (err) {
      console.error('Booking record error:', err);
    }

    const waUrl = buildWhatsAppBookingUrl(property);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    showToast(`Opening WhatsApp chat with ${property.agentName}...`);
  };

  const handleReportProperty = async (property) => {
    try {
      await updateDoc(getPublicDoc('properties', property.id), {
        reported: true
      });
      showToast('Listing flagged for Home Naija Admin review.');
    } catch (err) {
      showToast('Could not submit report right now.', 'error');
    }
  };

  const handleLogout = async () => {
    try {
      setUserProfile(null);
      setActiveView('home');
      showToast('Logged out successfully.');
    } catch (err) {
      showToast('Error signing out.', 'error');
    }
  };

  const agentAccess = getAgentAccessStatus(userProfile, platformSettings);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-white text-sm font-medium transition-all ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-800'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle className="w-5 h-5 shrink-0" /> : <CheckCircle2 className="w-5 h-5 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* TOP NAVIGATION HEADER */}
      <header className="sticky top-0 z-40 bg-white border-b border-emerald-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => {
              setActiveView('home');
              setSelectedProperty(null);
            }}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-700 flex items-center justify-center text-white shadow-md group-hover:bg-emerald-800 transition">
              <Home className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-emerald-900 block leading-none">
                {platformSettings.appName}
              </span>
              <span className="text-[11px] font-medium text-emerald-600 hidden sm:block">
                Verified Nigerian Real Estate
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setActiveView('home')}
              className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                activeView === 'home'
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Explore
            </button>

            {userProfile?.role === 'agent' && (
              <>
                <button
                  onClick={() => {
                    setEditingProperty(null);
                    setActiveView('post-property');
                  }}
                  className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 rounded-lg text-sm font-semibold shadow-sm transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>POST</span>
                </button>
                <button
                  onClick={() => setActiveView('agent-dashboard')}
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                    activeView === 'agent-dashboard'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Agent Hub
                </button>
              </>
            )}

            {userProfile?.role === 'admin' && (
              <button
                onClick={() => setActiveView('admin-dashboard')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                  activeView === 'admin-dashboard'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Owner Admin</span>
              </button>
            )}

            {!userProfile ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveView('auth')}
                  className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In / Register</span>
                </button>
                <button
                  onClick={() => setAdminLoginModal(true)}
                  title="Owner Admin Portal"
                  className="p-2 text-slate-400 hover:text-emerald-700 rounded-lg hover:bg-slate-100 transition"
                >
                  <Lock className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="hidden md:block text-right">
                  <div className="text-xs font-bold text-slate-800 leading-tight">
                    {userProfile.fullName}
                  </div>
                  <div className="text-[11px] font-medium text-emerald-700 capitalize">
                    {userProfile.role === 'agent' ? agentAccess.statusLabel : userProfile.role}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Log Out"
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* MAIN CONTENT VIEW ROUTER */}
      <main className="flex-1">
        {activeView === 'home' && (
          <HomeDiscoveryView
            platformSettings={platformSettings}
            rankedProperties={rankedProperties}
            sponsoredProperties={sponsoredProperties}
            isPropertyBoostActive={isPropertyBoostActive}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            locationFilter={locationFilter}
            setLocationFilter={setLocationFilter}
            onSelectProperty={handleOpenPropertyDetail}
            onBookInspection={handleBookInspection}
            onReportProperty={handleReportProperty}
            userProfile={userProfile}
            onNavigateAuth={() => setActiveView('auth')}
            onNavigatePost={() => setActiveView('post-property')}
          />
        )}

        {activeView === 'auth' && (
          <AuthRegistrationView
            firebaseUser={firebaseUser}
            allUsers={allUsers}
            platformSettings={platformSettings}
            onSuccess={(profile) => {
              setUserProfile(profile);
              setActiveView(profile.role === 'agent' ? 'agent-dashboard' : 'home');
              showToast(`Welcome to Home Naija, ${profile.fullName}!`);
            }}
            onCancel={() => setActiveView('home')}
          />
        )}

        {activeView === 'post-property' && userProfile?.role === 'agent' && (
          <SimplePropertyPostView
            userProfile={userProfile}
            agentAccess={agentAccess}
            editingProperty={editingProperty}
            agentPropertiesCount={properties.filter((p) => p.agentId === userProfile.uid).length}
            onSuccess={() => {
              setEditingProperty(null);
              setActiveView('agent-dashboard');
              showToast(editingProperty ? 'Property updated!' : 'Property published live on Home Naija!');
            }}
            onUpgradePlan={() => setActiveView('agent-dashboard')}
            onCancel={() => {
              setEditingProperty(null);
              setActiveView('agent-dashboard');
            }}
          />
        )}

        {activeView === 'agent-dashboard' && userProfile?.role === 'agent' && (
          <AgentDashboardView
            userProfile={userProfile}
            agentAccess={agentAccess}
            platformSettings={platformSettings}
            properties={properties.filter((p) => p.agentId === userProfile.uid)}
            bookings={bookings.filter((b) => b.agentId === userProfile.uid)}
            transactions={transactions.filter((t) => t.userId === userProfile.uid)}
            isPropertyBoostActive={isPropertyBoostActive}
            onNewPost={() => {
              setEditingProperty(null);
              setActiveView('post-property');
            }}
            onEditPost={(prop) => {
              setEditingProperty(prop);
              setActiveView('post-property');
            }}
            onDeletePost={async (propId) => {
              await deleteDoc(getPublicDoc('properties', propId));
              showToast('Property listing deleted.');
            }}
            onOpenSubscriptionPayment={(plan, billingCycle) =>
              setPaymentModal({ type: 'subscription', item: plan, billingCycle })
            }
            onOpenBoostPayment={(property, boostOption) =>
              setPaymentModal({ type: 'boost', item: boostOption, property })
            }
            onUpdateWhatsApp={async (newNumber) => {
              const formatted = formatNigerianWhatsApp(newNumber);
              await updateDoc(getPublicDoc('users', userProfile.uid), {
                whatsappNumber: formatted
              });
              setUserProfile({ ...userProfile, whatsappNumber: formatted });
              showToast('WhatsApp number updated across your profile!');
            }}
          />
        )}

        {activeView === 'admin-dashboard' && userProfile?.role === 'admin' && (
          <AdminOwnerDashboard
            platformSettings={platformSettings}
            allUsers={allUsers}
            properties={properties}
            transactions={transactions}
            bookings={bookings}
            isPropertyBoostActive={isPropertyBoostActive}
            onSaveSettings={async (updatedSettings) => {
              await setDoc(getPublicDoc('platform_settings', 'config'), updatedSettings);
              showToast('Platform settings & pricing saved!');
            }}
            onToggleVerifyAgent={async (agent) => {
              await updateDoc(getPublicDoc('users', agent.uid), {
                verified: !agent.verified
              });
              showToast(agent.verified ? 'Agent verification removed.' : 'Agent verified!');
            }}
            onToggleSuspendUser={async (u) => {
              await updateDoc(getPublicDoc('users', u.uid), {
                suspended: !u.suspended
              });
              showToast(u.suspended ? 'Account reactivated.' : 'Account suspended.');
            }}
            onDeleteProperty={async (propId) => {
              await deleteDoc(getPublicDoc('properties', propId));
              showToast('Listing removed by Administrator.');
            }}
            onToggleAdminBoost={async (prop) => {
              const active = isPropertyBoostActive(prop);
              await updateDoc(getPublicDoc('properties', prop.id), {
                isBoosted: !active,
                boostExpiresAt: !active ? Date.now() + 7 * 24 * 60 * 60 * 1000 : 0
              });
              showToast(!active ? 'Property featured by Admin!' : 'Featured status removed.');
            }}
          />
        )}
      </main>

      {selectedProperty && (
        <PropertyDetailModal
          property={selectedProperty}
          isBoosted={isPropertyBoostActive(selectedProperty)}
          onClose={() => setSelectedProperty(null)}
          onBookInspection={(e) => handleBookInspection(selectedProperty, e)}
          onReport={() => handleReportProperty(selectedProperty)}
        />
      )}

      {paymentModal && userProfile && (
        <PaymentCheckoutModal
          modalData={paymentModal}
          userProfile={userProfile}
          platformSettings={platformSettings}
          existingTransactions={transactions}
          onClose={() => setPaymentModal(null)}
          onPaymentVerified={(msg, updatedProfile) => {
            if (updatedProfile) setUserProfile(updatedProfile);
            setPaymentModal(null);
            showToast(msg);
          }}
        />
      )}

      {adminLoginModal && (
        <AdminLoginModal
          firebaseUser={firebaseUser}
          onClose={() => setAdminLoginModal(false)}
          onAuthenticated={(adminProfile) => {
            setUserProfile(adminProfile);
            setAdminLoginModal(false);
            setActiveView('admin-dashboard');
            showToast('Authenticated as Home Naija Platform Owner.');
          }}
        />
      )}

      <footer className="bg-emerald-950 text-emerald-100 py-10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-700 flex items-center justify-center text-white">
              <Home className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-white">{platformSettings.appName}</div>
              <div className="text-xs text-emerald-300">
                Connecting Nigerian Property Agents & Homeseekers Directly via WhatsApp
              </div>
            </div>
          </div>
          <div className="text-xs text-emerald-300 text-center md:text-right">
            Payments powered by {platformSettings.paymentProvider} • All Agent Listings & Subscriptions Verified
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// 5. HOME SCREEN & PROPERTY DISCOVERY VIEW
// ============================================================================
function HomeDiscoveryView({
  platformSettings,
  rankedProperties,
  sponsoredProperties,
  isPropertyBoostActive,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  locationFilter,
  setLocationFilter,
  onSelectProperty,
  onBookInspection,
  onReportProperty,
  userProfile,
  onNavigateAuth,
  onNavigatePost
}) {
  const categories = [
    { id: 'ALL', label: 'All Properties' },
    { id: 'RENT', label: 'For Rent' },
    { id: 'SALE', label: 'For Sale' },
    { id: 'APARTMENT', label: 'Apartments / Flats' },
    { id: 'DUPLEX', label: 'Duplexes' },
    { id: 'LAND', label: 'Land & Plots' }
  ];

  const popularLocations = ['Lagos', 'Lekki', 'Abuja', 'Port Harcourt', 'Choba', 'Ikeja', 'Gwarinpa'];

  return (
    <div>
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-700 text-white py-12 sm:py-16 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm px-3.5 py-1.5 rounded-full text-xs font-semibold text-emerald-100 mb-5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Direct WhatsApp Inspection Booking • Zero Middleman Delay</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 leading-tight">
            Find Your Next Home or Land Anywhere in Nigeria
          </h1>
          <p className="text-emerald-100 text-base sm:text-lg max-w-2xl mx-auto mb-8">
            Browse verified apartments, duplexes, and commercial properties. Book physical or video inspections directly with the listing agent on WhatsApp.
          </p>

          <div className="bg-white p-3 sm:p-4 rounded-2xl shadow-xl max-w-4xl mx-auto text-slate-900">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search e.g. 2-bedroom apartment, duplex, ₦1.5m..."
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="md:col-span-4 relative">
                <MapPin className="w-5 h-5 text-emerald-600 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  placeholder="City or Area (e.g. Lekki, Port Harcourt)"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  onClick={() => {}}
                  className="w-full h-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-sm shadow-md transition"
                >
                  Search
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100 text-xs">
              <span className="text-slate-500 font-medium">Popular Areas:</span>
              {popularLocations.map((loc) => (
                <button
                  key={loc}
                  onClick={() => setLocationFilter(locationFilter === loc ? '' : loc)}
                  className={`px-2.5 py-1 rounded-full font-medium transition ${
                    locationFilter === loc
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {loc}
                </button>
              ))}
              {(searchQuery || locationFilter || categoryFilter !== 'ALL') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setLocationFilter('');
                    setCategoryFilter('ALL');
                  }}
                  className="ml-auto text-red-600 font-semibold hover:underline"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition ${
                  categoryFilter === cat.id
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-400'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {!userProfile ? (
            <button
              onClick={onNavigateAuth}
              className="inline-flex items-center gap-2 text-sm font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 px-4 py-2 rounded-xl transition self-start sm:self-auto"
            >
              <Building2 className="w-4 h-4" />
              <span>Are you an Agent? Start {platformSettings.trialDays}-Day Free Trial</span>
            </button>
          ) : userProfile.role === 'agent' ? (
            <button
              onClick={onNavigatePost}
              className="inline-flex items-center gap-2 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 px-4 py-2 rounded-xl shadow-sm transition self-start sm:self-auto"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post New Property</span>
            </button>
          ) : null}
        </div>

        {sponsoredProperties.length > 0 && !searchQuery && !locationFilter && categoryFilter === 'ALL' && (
          <section className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-amber-100 text-amber-700 rounded-lg">
                  <Zap className="w-5 h-5 fill-amber-500" />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">Sponsored & Featured Properties</h2>
                  <p className="text-xs text-slate-500">Promoted listings from verified Nigerian real estate agents</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sponsoredProperties.map((prop) => (
                <PropertyCard
                  key={`sponsored_${prop.id}`}
                  property={prop}
                  isBoosted={true}
                  onSelect={() => onSelectProperty(prop)}
                  onBookInspection={(e) => onBookInspection(prop, e)}
                  onReport={() => onReportProperty(prop)}
                />
              ))}
            </div>
          </section>
        )}

        <section className="mt-10">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {searchQuery || locationFilter || categoryFilter !== 'ALL'
                  ? `Matching Properties (${rankedProperties.length})`
                  : 'Available Properties Across Nigeria'}
              </h2>
              <p className="text-xs text-slate-500">
                {rankedProperties.some((p) => isPropertyBoostActive(p))
                  ? 'Sponsored matching properties appear first, followed by recent listings'
                  : 'Click "Book Inspection" to message the property agent directly on WhatsApp'}
              </p>
            </div>
          </div>

          {rankedProperties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-slate-800 mb-1">No matching properties found</h3>
              <p className="text-sm text-slate-500 mb-4">
                Try searching with broader keywords or register as an agent to upload your first property listing.
              </p>
              {(searchQuery || locationFilter || categoryFilter !== 'ALL') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setLocationFilter('');
                    setCategoryFilter('ALL');
                  }}
                  className="px-5 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-xl hover:bg-emerald-800"
                >
                  Reset Search Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rankedProperties.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  isBoosted={isPropertyBoostActive(prop)}
                  onSelect={() => onSelectProperty(prop)}
                  onBookInspection={(e) => onBookInspection(prop, e)}
                  onReport={() => onReportProperty(prop)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// ============================================================================
// 6. PROPERTY LISTING CARD COMPONENT
// ============================================================================
function PropertyCard({ property, isBoosted, onSelect, onBookInspection, onReport }) {
  const thumbIdx =
    typeof property.thumbnailIndex === 'number' &&
    property.images &&
    property.images[property.thumbnailIndex]
      ? property.thumbnailIndex
      : 0;

  const mainImage =
    property.images && property.images.length > 0
      ? property.images[thumbIdx]
      : '';

  return (
    <div
      onClick={onSelect}
      className={`group bg-white rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer flex flex-col justify-between hover:shadow-xl ${
        isBoosted
          ? 'border-amber-400 ring-1 ring-amber-300/60 shadow-md'
          : 'border-slate-200 shadow-sm'
      }`}
    >
      <div>
        <div className="relative h-56 bg-slate-900 overflow-hidden flex items-center justify-center">
          {mainImage ? (
            <img
              src={mainImage}
              alt="Nigerian Property"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : property.videoUrl ? (
            <video
              src={property.videoUrl}
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-slate-400 flex flex-col items-center gap-1 text-xs">
              <Building2 className="w-8 h-8" />
              <span>No Preview Image</span>
            </div>
          )}

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {isBoosted && (
              <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow">
                <Zap className="w-3 h-3 fill-white" />
                SPONSORED
              </span>
            )}
            {property.videoUrl && (
              <span className="inline-flex items-center gap-1 bg-slate-900/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                <Video className="w-3 h-3" />
                Video Tour
              </span>
            )}
            {property.images?.length > 1 && (
              <span className="inline-flex items-center gap-1 bg-black/65 text-white text-[11px] font-medium px-2 py-1 rounded-full">
                <ImageIcon className="w-3 h-3" />
                {property.images.length}
              </span>
            )}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onReport();
            }}
            title="Report misleading listing"
            className="absolute top-3 right-3 p-1.5 bg-white/85 hover:bg-white text-slate-600 hover:text-red-600 rounded-full shadow-sm transition"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
            <span className="font-semibold text-emerald-800 flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              {property.agentName}
              {property.agentVerified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 fill-emerald-100" />
              )}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" /> {property.views || 0}
            </span>
          </div>

          <p className="text-slate-800 text-sm leading-relaxed line-clamp-3 font-medium">
            {property.description}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 flex items-center gap-2">
        <button
          onClick={onBookInspection}
          className="flex-1 flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-bold text-sm py-3 px-4 rounded-xl shadow-sm transition"
        >
          <MessageCircle className="w-4 h-4 fill-white/20" />
          <span>Book Inspection</span>
        </button>
        <button
          onClick={onSelect}
          className="px-3.5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
        >
          Details
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// 7. PROPERTY FULL DETAIL MODAL (PHOTOS, VIDEO PLAYER & WHATSAPP CTA)
// ============================================================================
function PropertyDetailModal({ property, isBoosted, onClose, onBookInspection, onReport }) {
  const [activeImgIdx, setActiveImgIdx] = useState(
    typeof property.thumbnailIndex === 'number' ? property.thumbnailIndex : 0
  );
  const images = property.images && property.images.length > 0 ? property.images : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isBoosted && (
              <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1">
                <Zap className="w-3 h-3 fill-amber-500" /> SPONSORED
              </span>
            )}
            <span className="text-sm font-bold text-slate-700">Property Inspection Details</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 max-h-[80vh] overflow-y-auto space-y-6">
          {images.length > 0 && (
            <div>
              <div className="h-72 sm:h-96 bg-slate-900 rounded-xl overflow-hidden">
                <img
                  src={images[activeImgIdx]}
                  alt="Property full preview"
                  className="w-full h-full object-contain"
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImgIdx(idx)}
                      className={`w-20 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                        activeImgIdx === idx ? 'border-emerald-600' : 'border-transparent opacity-60'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {property.videoUrl && (
            <div className="bg-slate-900 rounded-xl overflow-hidden">
              <div className="px-4 py-2 bg-slate-800 text-white text-xs font-semibold flex items-center gap-2">
                <Video className="w-4 h-4 text-emerald-400" />
                <span>Original Quality Property Video Tour</span>
              </div>
              <video
                src={property.videoUrl}
                controls
                playsInline
                className="w-full max-h-80 bg-black"
              />
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Property Description & Pricing
            </h3>
            <p className="text-slate-800 text-base leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100">
              {property.description}
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-emerald-700 uppercase">Listed By Agent</div>
              <div className="text-lg font-extrabold text-emerald-950 flex items-center gap-1.5">
                <span>{property.agentName}</span>
                {property.agentVerified && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </div>
              <div className="text-xs text-emerald-800 mt-0.5 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5" />
                <span>WhatsApp: +{formatNigerianWhatsApp(property.agentWhatsApp)}</span>
              </div>
            </div>

            <button
              onClick={onBookInspection}
              className="flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-6 py-3.5 rounded-xl shadow-md transition"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Book Inspection on WhatsApp</span>
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-2">
            <span>Views: {property.views || 0} • Inspection Inquiries: {property.bookingsCount || 0}</span>
            <button onClick={onReport} className="text-red-500 hover:underline flex items-center gap-1">
              <Flag className="w-3.5 h-3.5" /> Report Listing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. USER REGISTRATION & LOGIN VIEW (AGENTS & CLIENTS)
// ============================================================================
function AuthRegistrationView({ firebaseUser, allUsers, platformSettings, onSuccess, onCancel }) {
  const [mode, setMode] = useState('register');
  const [accountType, setAccountType] = useState('agent');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let currentAuthUser = auth.currentUser || firebaseUser;
      if (!currentAuthUser) {
        try {
          if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            const cred = await signInWithCustomToken(auth, __initial_auth_token);
            currentAuthUser = cred.user;
          } else {
            const cred = await signInAnonymously(auth);
            currentAuthUser = cred.user;
          }
        } catch (anonErr) {
          // Proceed with Email/Password or Firestore account creation if Anonymous Auth is disabled
          console.warn('Anonymous session skipped:', anonErr.code);
        }
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (mode === 'register') {
        if (!fullName.trim() || !normalizedEmail || !password.trim()) {
          throw new Error('Please fill in your full name, email, and password.');
        }
        if (accountType === 'agent' && (!phoneNumber.trim() || !whatsappNumber.trim())) {
          throw new Error('Agents must provide both a Phone Number and a WhatsApp Number for client bookings.');
        }

        const existingUser = allUsers.find((u) => (u.email || '').toLowerCase() === normalizedEmail);
        if (existingUser) {
          throw new Error('An account with this email already exists. Please sign in instead.');
        }

        let uid = `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

        try {
          const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
          uid = cred.user.uid;
        } catch (authErr) {
          if (authErr.code === 'auth/email-already-in-use') {
            throw new Error('An account with this email already exists. Please sign in.');
          }
          if (
            authErr.code !== 'auth/operation-not-allowed' &&
            authErr.code !== 'auth/admin-restricted-operation'
          ) {
            throw authErr;
          }
        }

        const now = Date.now();
        const trialDurationMs = (platformSettings.trialDays || 30) * 24 * 60 * 60 * 1000;

        const profileData = {
          uid,
          authSessionUid: currentAuthUser?.uid || uid,
          role: accountType,
          fullName: fullName.trim(),
          email: normalizedEmail,
          passwordHash: btoa(password),
          phoneNumber: phoneNumber.trim(),
          whatsappNumber: accountType === 'agent' ? formatNigerianWhatsApp(whatsappNumber) : '',
          verified: false,
          suspended: false,
          createdAt: now,
          trialEndsAt: accountType === 'agent' ? now + trialDurationMs : 0,
          subscriptionPlan: null,
          subscriptionEndsAt: 0
        };

        await setDoc(getPublicDoc('users', uid), profileData);
        onSuccess(profileData);
      } else {
        let profile = null;

        try {
          const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
          const snap = await getDoc(getPublicDoc('users', cred.user.uid));
          if (snap.exists()) {
            profile = snap.data();
          }
        } catch (authErr) {
          if (
            authErr.code !== 'auth/operation-not-allowed' &&
            authErr.code !== 'auth/admin-restricted-operation' &&
            authErr.code !== 'auth/invalid-credential' &&
            authErr.code !== 'auth/user-not-found'
          ) {
            throw authErr;
          }
        }

        if (!profile) {
          const snapAll = await getDocs(getPublicCol('users'));
          const matched = snapAll.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .find((u) => (u.email || '').toLowerCase() === normalizedEmail);

          if (!matched) {
            throw new Error('No account found with this email. Please register first.');
          }
          if (matched.passwordHash && matched.passwordHash !== btoa(password)) {
            throw new Error('Incorrect password. Please try again.');
          }
          profile = matched;
        }

        if (profile.suspended) {
          throw new Error('Your account has been suspended by Home Naija Administration.');
        }

        onSuccess(profile);
      }
    } catch (err) {
      setError((err.message || 'Authentication failed').replace('Firebase:', '').trim());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-emerald-800 px-6 py-6 text-white">
          <h2 className="text-2xl font-extrabold">
            {mode === 'register' ? 'Create Your Home Naija Account' : 'Welcome Back to Home Naija'}
          </h2>
          <p className="text-emerald-100 text-sm mt-1">
            {mode === 'register'
              ? `Property Agents automatically get a ${platformSettings.trialDays}-day free trial!`
              : 'Sign in to manage your properties, subscriptions, or saved inspections.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                Select Account Type
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAccountType('agent')}
                  className={`p-3.5 rounded-xl border-2 text-left transition ${
                    accountType === 'agent'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-sm flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-emerald-700" />
                    Property Agent
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Post properties & get WhatsApp leads
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAccountType('client')}
                  className={`p-3.5 rounded-xl border-2 text-left transition ${
                    accountType === 'client'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-sm flex items-center gap-1.5">
                    <User className="w-4 h-4 text-emerald-700" />
                    Property Seeker
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Browse & book home inspections
                  </div>
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name / Agency Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Tunde Bakare Properties"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="agent@example.com"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  required={accountType === 'agent'}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="e.g. 08012345678"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              {accountType === 'agent' && (
                <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                  <label className="block text-xs font-extrabold text-emerald-900 mb-1">
                    WhatsApp Number (For Client Inspection Bookings) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="e.g. 08012345678 or 2348012345678"
                    className="w-full px-4 py-2.5 bg-white border border-emerald-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                  />
                  <p className="text-[11px] text-emerald-700 mt-1">
                    Clients clicking "Book Inspection" on your properties will message this exact WhatsApp number directly.
                  </p>
                </div>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-md transition disabled:opacity-50"
          >
            {loading
              ? 'Processing...'
              : mode === 'register'
              ? accountType === 'agent'
                ? `Register & Start ${platformSettings.trialDays}-Day Free Trial`
                : 'Create Client Account'
              : 'Sign In'}
          </button>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'register' ? 'login' : 'register');
                setError('');
              }}
              className="text-emerald-700 font-bold hover:underline"
            >
              {mode === 'register' ? 'Already have an account? Sign In' : 'Need an account? Register'}
            </button>
            <button type="button" onClick={onCancel} className="text-slate-500 hover:underline">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 9. ULTRA-SIMPLE PROPERTY POSTING VIEW (ONLY IMAGE, VIDEO, DESCRIPTION, PUBLISH)
// ============================================================================
function SimplePropertyPostView({
  userProfile,
  agentAccess,
  editingProperty,
  agentPropertiesCount,
  onSuccess,
  onUpgradePlan,
  onCancel
}) {
  const [images, setImages] = useState(editingProperty?.images || []);
  const [thumbnailIndex, setThumbnailIndex] = useState(
    typeof editingProperty?.thumbnailIndex === 'number' ? editingProperty.thumbnailIndex : 0
  );
  const [videoUrl, setVideoUrl] = useState(editingProperty?.videoUrl || '');
  const [description, setDescription] = useState(editingProperty?.description || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isLimitReached = !editingProperty && agentPropertiesCount >= agentAccess.listingLimit;
  const isRestricted = !editingProperty && (!agentAccess.isActive || isLimitReached);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    try {
      const processed = await Promise.all(files.slice(0, 5).map(processHighQualityImage));
      setImages((prev) => [...prev, ...processed].slice(0, 6));
    } catch (err) {
      setError('Could not process one or more images. Please try standard JPG/PNG photos.');
    }
  };

  const handleRemoveImage = (removeIdx) => {
    const updated = images.filter((_, idx) => idx !== removeIdx);
    setImages(updated);
    if (thumbnailIndex === removeIdx) {
      setThumbnailIndex(0);
    } else if (thumbnailIndex > removeIdx) {
      setThumbnailIndex(thumbnailIndex - 1);
    }
  };

  const handleVideoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (file.size <= 900 * 1024) {
      const reader = new FileReader();
      reader.onload = (ev) => setVideoUrl(ev.target.result);
      reader.readAsDataURL(file);
    } else {
      const objectUrl = URL.createObjectURL(file);
      setVideoUrl(objectUrl);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (isRestricted) return;

    if (!description.trim()) {
      setError('Please write a property description (include location, price/rent, and property type).');
      return;
    }

    if (images.length === 0 && !videoUrl) {
      setError('Please upload at least one property photo or video.');
      return;
    }

    setSubmitting(true);
    setError('');

    const safeThumbIdx = images[thumbnailIndex] ? thumbnailIndex : 0;

    try {
