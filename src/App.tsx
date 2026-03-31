/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Trash2, 
  CreditCard, 
  Calendar, 
  PieChart, 
  Bell, 
  Sun, 
  Moon, 
  X,
  ChevronRight,
  LayoutDashboard,
  ListFilter,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types & Constants ---

type Category = 'Streaming' | 'Software' | 'Gaming' | 'Utilities' | 'Education' | 'Music';

interface Subscription {
  id: string;
  name: string;
  cost: number;
  billingDate: string; // ISO date string
  category: Category;
  createdAt: number;
}

const CATEGORIES: Category[] = ['Streaming', 'Software', 'Gaming', 'Utilities', 'Education', 'Music'];

const CATEGORY_COLORS: Record<Category, string> = {
  Streaming: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  Software: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Gaming: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  Utilities: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Education: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Music: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
};

// --- Helper Functions ---

const calculateDaysRemaining = (billingDateStr: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const billingDate = new Date(billingDateStr);
  billingDate.setHours(0, 0, 0, 0);
  
  // Set the billing date to the current month/year
  billingDate.setFullYear(today.getFullYear());
  billingDate.setMonth(today.getMonth());
  
  // If the date has already passed this month, move to next month
  if (billingDate < today) {
    billingDate.setMonth(billingDate.getMonth() + 1);
  }
  
  const diffTime = billingDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

// --- Components ---

export default function App() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'cost' | 'date'>('date');
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  // Form State
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [billingDate, setBillingDate] = useState('');
  const [category, setCategory] = useState<Category>('Streaming');

  // Load data
  useEffect(() => {
    const savedSubs = localStorage.getItem('subtrack_subscriptions');
    if (savedSubs && JSON.parse(savedSubs).length > 0) {
      setSubscriptions(JSON.parse(savedSubs));
    } else {
      // Seed Demo Data
      const today = new Date();
      
      const getRelativeDate = (daysOut: number) => {
        const date = new Date(today);
        date.setDate(today.getDate() + daysOut);
        return date.toISOString().split('T')[0];
      };

      const demoSubs: Subscription[] = [
        {
          id: 'demo-1',
          name: 'Netflix',
          cost: 10,
          billingDate: getRelativeDate(2),
          category: 'Streaming',
          createdAt: Date.now()
        },
        {
          id: 'demo-2',
          name: 'Spotify',
          cost: 6,
          billingDate: getRelativeDate(5),
          category: 'Music',
          createdAt: Date.now() + 1
        },
        {
          id: 'demo-3',
          name: 'ChatGPT',
          cost: 20,
          billingDate: getRelativeDate(1),
          category: 'Software',
          createdAt: Date.now() + 2
        }
      ];
      setSubscriptions(demoSubs);
    }
    const savedTheme = localStorage.getItem('subtrack_theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
    }
  }, []);

  // Save data
  useEffect(() => {
    localStorage.setItem('subtrack_subscriptions', JSON.stringify(subscriptions));
  }, [subscriptions]);

  useEffect(() => {
    localStorage.setItem('subtrack_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Calculations
  const totalMonthlyCost = useMemo(() => {
    return subscriptions.reduce((acc, sub) => acc + sub.cost, 0);
  }, [subscriptions]);

  const upcomingReminders = useMemo(() => {
    return subscriptions
      .map(sub => ({ ...sub, daysLeft: calculateDaysRemaining(sub.billingDate) }))
      .filter(sub => sub.daysLeft <= 3 && !dismissedIds.includes(sub.id))
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [subscriptions, dismissedIds]);

  const sortedSubscriptions = useMemo(() => {
    return [...subscriptions].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'cost') return b.cost - a.cost;
      if (sortBy === 'date') return calculateDaysRemaining(a.billingDate) - calculateDaysRemaining(b.billingDate);
      return 0;
    });
  }, [subscriptions, sortBy]);

  // Actions
  const handleAddSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !cost || !billingDate) return;

    const newSub: Subscription = {
      id: crypto.randomUUID(),
      name,
      cost: parseFloat(cost),
      billingDate,
      category,
      createdAt: Date.now(),
    };

    setSubscriptions([...subscriptions, newSub]);
    setName('');
    setCost('');
    setBillingDate('');
    setCategory('Streaming');
    setShowAddForm(false);
  };

  const handleDeleteSubscription = (id: string) => {
    if (window.confirm('Are you sure you want to delete this subscription?')) {
      setSubscriptions(subscriptions.filter(sub => sub.id !== id));
      setDismissedIds(prev => prev.filter(dId => dId !== id));
    }
  };

  const handleDismissReminder = (id: string) => {
    setDismissedIds(prev => [...prev, id]);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans">
      {/* Notification Banner */}
      <AnimatePresence>
        {upcomingReminders.length > 0 && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`overflow-hidden transition-colors duration-500 ${
              upcomingReminders[0].daysLeft <= 1 
                ? 'bg-gradient-to-r from-rose-600 to-pink-600' 
                : 'bg-gradient-to-r from-indigo-600 to-violet-600'
            } text-white shadow-lg`}
          >
            <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-1.5 rounded-lg backdrop-blur-sm">
                  <Bell size={18} className={upcomingReminders[0].daysLeft <= 1 ? "animate-pulse" : "animate-bounce"} />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                  <span className="text-sm font-bold tracking-wide">
                    Reminder: {upcomingReminders[0].name} renews in {upcomingReminders[0].daysLeft} day{upcomingReminders[0].daysLeft !== 1 ? 's' : ''}
                  </span>
                  <span className="text-[10px] bg-black/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest hidden sm:inline-block">
                    Action Required
                  </span>
                </div>
              </div>
              <button 
                onClick={() => handleDismissReminder(upcomingReminders[0].id)}
                className="hover:bg-white/20 p-2 rounded-xl transition-all active:scale-90"
                aria-label="Dismiss notification"
              >
                <X size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <nav className="border-bottom border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold italic">S</div>
            <h1 className="text-xl font-bold tracking-tight">SubTrack</h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle theme"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button 
              onClick={() => setShowAddForm(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-indigo-500/20"
            >
              <Plus size={18} />
              <span>Add Sub</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Dashboard Summary */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <motion.div 
            whileHover={{ y: -4 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <CreditCard size={20} />
              </div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Monthly Spend</span>
            </div>
            <h3 className="text-3xl font-bold">{formatCurrency(totalMonthlyCost)}</h3>
            <p className="text-sm text-slate-500 mt-1">Total from {subscriptions.length} services</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -4 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg">
                <PieChart size={20} />
              </div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Subs</span>
            </div>
            <h3 className="text-3xl font-bold">{subscriptions.length}</h3>
            <p className="text-sm text-slate-500 mt-1">Across {new Set(subscriptions.map(s => s.category)).size} categories</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -4 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg">
                <Calendar size={20} />
              </div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Upcoming</span>
            </div>
            <h3 className="text-3xl font-bold">{upcomingReminders.length}</h3>
            <p className="text-sm text-slate-500 mt-1">Renewing in the next 3 days</p>
          </motion.div>
        </section>

        {/* List Header & Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <LayoutDashboard size={20} className="text-indigo-600" />
            Your Subscriptions
          </h2>
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-medium px-3 text-slate-400 flex items-center gap-1">
              <ListFilter size={14} /> Sort by:
            </span>
            {(['date', 'cost', 'name'] as const).map((option) => (
              <button
                key={option}
                onClick={() => setSortBy(option)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-all ${
                  sortBy === option 
                    ? 'bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {/* Subscriptions List */}
        <div className="grid grid-cols-1 gap-4">
          <AnimatePresence mode="popLayout">
            {sortedSubscriptions.length > 0 ? (
              sortedSubscriptions.map((sub) => {
                const daysLeft = calculateDaysRemaining(sub.billingDate);
                const isUrgent = daysLeft <= 3;

                return (
                  <motion.div
                    key={sub.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold ${CATEGORY_COLORS[sub.category]}`}>
                        {sub.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">{sub.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${CATEGORY_COLORS[sub.category]}`}>
                            {sub.category}
                          </span>
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Calendar size={12} /> Next: {new Date(sub.billingDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-8">
                      <div className="text-right">
                        <div className="text-lg font-bold">{formatCurrency(sub.cost)}</div>
                        <div className="text-xs text-slate-400">per month</div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className={`text-right hidden sm:block ${isUrgent ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-500'}`}>
                          <div className="text-sm">{daysLeft} days</div>
                          <div className="text-[10px] uppercase tracking-widest opacity-60">Remaining</div>
                        </div>
                        <button 
                          onClick={() => handleDeleteSubscription(sub.id)}
                          className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-20 flex flex-col items-center justify-center text-slate-400"
              >
                <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
                  <CreditCard size={32} className="opacity-20" />
                </div>
                <p className="text-lg font-medium">No subscriptions yet</p>
                <p className="text-sm opacity-60">Add your first service to start tracking</p>
                <button 
                  onClick={() => setShowAddForm(true)}
                  className="mt-6 text-indigo-600 font-semibold hover:underline flex items-center gap-1"
                >
                  <Plus size={16} /> Add Subscription
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Add Subscription Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddForm(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-xl font-bold">New Subscription</h3>
                <button 
                  onClick={() => setShowAddForm(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <form onSubmit={handleAddSubscription} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Service Name</label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Netflix, Spotify"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Monthly Cost ($)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={cost}
                      onChange={(e) => setCost(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Billing Date</label>
                    <input 
                      type="date" 
                      required
                      value={billingDate}
                      onChange={(e) => setBillingDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Category</label>
                  <div className="grid grid-cols-3 gap-2">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`px-2 py-2 text-[10px] font-bold rounded-lg transition-all border ${
                          category === cat 
                            ? 'bg-indigo-600 border-indigo-600 text-white' 
                            : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-500 hover:border-indigo-400'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-500/30 transition-all active:scale-[0.98]"
                  >
                    Create Subscription
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 py-12 border-t border-slate-200 dark:border-slate-800 mt-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-slate-400 rounded flex items-center justify-center text-white text-xs font-bold italic">S</div>
            <span className="text-sm font-bold">SubTrack</span>
          </div>
          <p className="text-xs font-medium">© 2026 SubTrack Prototype. Built for demo purposes.</p>
          <div className="flex items-center gap-4">
            <AlertCircle size={16} />
            <span className="text-xs">Data stored locally in browser</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
