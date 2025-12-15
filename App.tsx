import React, { useState } from 'react';
import { LayoutGrid, ShoppingCart, Settings, LogOut, Store, Smartphone, UserCheck } from 'lucide-react';
import { POS } from './components/POS';
import { Dashboard } from './components/Dashboard';
import { CustomerPortal } from './components/CustomerPortal';
import { MOCK_CUSTOMERS, MOCK_TRANSACTIONS } from './services/mockData';
import { Customer, Transaction } from './types';

type ViewMode = 'landing' | 'staff' | 'customer';

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('landing');
  const [activeStaffTab, setActiveStaffTab] = useState<'pos' | 'dashboard'>('pos');
  
  // "Database" State
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [transactions, setTransactions] = useState<Transaction[]>(MOCK_TRANSACTIONS);

  const handleTransactionComplete = (txn: Transaction) => {
    setTransactions(prev => [txn, ...prev]);
  };

  const handleUpdateCustomerPoints = (customerId: string, newBalance: number) => {
    setCustomers(prev => prev.map(c => 
      c.id === customerId ? { ...c, pointsBalance: newBalance } : c
    ));
  };

  // Handle New Customer Registration from Portal
  const handleRegisterCustomer = (name: string, mobile: string) => {
    const newCustomer: Customer = {
      id: `C${Date.now()}`,
      name: name,
      mobile: mobile,
      pointsBalance: 50, // Sign up bonus!
      tier: 'Silver',
      visits: 0
    };
    setCustomers(prev => [...prev, newCustomer]);
    return newCustomer;
  };

  // --- LANDING SCREEN (Role Selection) ---
  if (viewMode === 'landing') {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-6 text-white relative overflow-hidden">
        {/* Decorative background */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <div className="absolute top-10 left-10 w-64 h-64 bg-indigo-500 rounded-full blur-3xl"></div>
            <div className="absolute bottom-10 right-10 w-96 h-96 bg-purple-500 rounded-full blur-3xl"></div>
        </div>

        <div className="z-10 text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/10 rounded-2xl mb-4 backdrop-blur-sm border border-white/10">
                <Store size={32} className="text-indigo-300" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight mb-2">LoyalFlow POS</h1>
            <p className="text-gray-400">Select your login mode to continue</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl z-10">
            {/* Staff Card */}
            <button 
                onClick={() => setViewMode('staff')}
                className="bg-white/5 hover:bg-white/10 border border-white/10 p-8 rounded-2xl flex flex-col items-center transition-all hover:scale-105 group"
            >
                <div className="w-20 h-20 bg-indigo-600 rounded-full flex items-center justify-center mb-4 shadow-lg group-hover:shadow-indigo-500/50 transition-all">
                    <Store size={32} className="text-white" />
                </div>
                <h3 className="text-xl font-bold">Store Manager</h3>
                <p className="text-sm text-gray-400 mt-2 text-center">Manage billing, inventory, and analytics.</p>
            </button>

            {/* Customer Card */}
            <button 
                onClick={() => setViewMode('customer')}
                className="bg-white/5 hover:bg-white/10 border border-white/10 p-8 rounded-2xl flex flex-col items-center transition-all hover:scale-105 group"
            >
                <div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mb-4 shadow-lg group-hover:shadow-green-500/50 transition-all">
                    <UserCheck size={32} className="text-white" />
                </div>
                <h3 className="text-xl font-bold">Customer Login</h3>
                <p className="text-sm text-gray-400 mt-2 text-center">Check your points, history, and digital bills.</p>
            </button>
        </div>
      </div>
    );
  }

  // --- CUSTOMER PORTAL MODE ---
  if (viewMode === 'customer') {
    return (
        <CustomerPortal 
            customers={customers}
            transactions={transactions}
            onRegister={handleRegisterCustomer}
            onBack={() => setViewMode('landing')}
        />
    );
  }

  // --- STAFF MODE (Existing POS Layout) ---
  return (
    <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col z-20 shadow-lg">
        <div className="p-6 flex items-center gap-3 border-b border-gray-100">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold">L</div>
          <span className="text-xl font-bold tracking-tight text-gray-800">LoyalFlow</span>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => setActiveStaffTab('pos')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeStaffTab === 'pos' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'}`}
          >
            <ShoppingCart size={20} />
            Billing & POS
          </button>

          <button 
            onClick={() => setActiveStaffTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${activeStaffTab === 'dashboard' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'}`}
          >
            <LayoutGrid size={20} />
            Dashboard
          </button>

          <div className="pt-4 mt-4 border-t border-gray-100">
            <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 cursor-not-allowed">
                <Settings size={20} />
                Settings
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-gray-100">
            <div className="flex items-center gap-3 px-4 py-2 hover:bg-red-50 rounded-lg cursor-pointer transition-colors" onClick={() => setViewMode('landing')}>
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">JS</div>
                <div className="flex-1">
                    <p className="text-sm font-bold text-gray-700">John Smith</p>
                    <p className="text-xs text-gray-400">Store Manager</p>
                </div>
                <LogOut size={16} className="text-gray-400 hover:text-red-500"/>
            </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden">
        {activeStaffTab === 'pos' && (
            <POS 
                customers={customers} 
                transactions={transactions}
                onTransactionComplete={handleTransactionComplete}
                onUpdateCustomerPoints={handleUpdateCustomerPoints}
            />
        )}
        {activeStaffTab === 'dashboard' && (
            <div className="h-full overflow-y-auto">
                <Dashboard customers={customers} transactions={transactions} />
            </div>
        )}
      </main>

    </div>
  );
}

export default App;