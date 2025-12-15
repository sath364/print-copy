import React, { useState, useEffect, useMemo } from 'react';
import { Customer, Product, CartItem, Transaction, PointRuleConfig } from '../types';
import { MOCK_PRODUCTS } from '../services/mockData';
import { Search, Plus, Trash2, ShoppingCart, Award, Gift, Sparkles, Loader2, Printer, CheckCircle, MessageSquare, FileText, Zap, ChevronRight } from 'lucide-react';
import { CustomerApproval } from './CustomerApproval';
import { Invoice } from './Invoice';
import { GoogleGenAI } from "@google/genai";

interface POSProps {
  customers: Customer[];
  transactions: Transaction[];
  onTransactionComplete: (transaction: Transaction) => void;
  onUpdateCustomerPoints: (customerId: string, newBalance: number) => void;
}

// APOLLO SPECIFIC RULES
const APOLLO_RULES = {
  creditsPer100Copies: 10,
  bonus500: 50,
  bonus1000: 120,
  redemptionRate: 1, // 1 Credit = ₹1
  maxRedeemPercent: 20,
  minRedeemCredits: 100
};

const POSToast = ({ message, title, type }: { message: string, title: string, type: 'info' | 'success' | 'warning' }) => (
    <div className={`fixed top-6 right-6 z-50 p-4 rounded-xl shadow-2xl flex items-start gap-3 animate-in slide-in-from-right-full border-l-4 max-w-sm backdrop-blur-md ${
        type === 'success' ? 'bg-white/95 border-green-500 text-gray-800' : 
        type === 'warning' ? 'bg-white/95 border-amber-500 text-gray-800' :
        'bg-slate-800 border-indigo-500 text-white'
    }`}>
        <div className={`mt-0.5 p-1 rounded-full ${type === 'success' ? 'bg-green-100 text-green-600' : type === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-indigo-500/20 text-indigo-300'}`}>
            {type === 'success' ? <CheckCircle size={18} /> : type === 'warning' ? <Zap size={18} /> : <MessageSquare size={18} />}
        </div>
        <div>
            <p className={`text-xs font-bold uppercase tracking-wider mb-0.5 ${type !== 'info' ? 'opacity-70' : 'text-indigo-300'}`}>{title}</p>
            <p className="text-sm font-medium leading-snug">{message}</p>
        </div>
    </div>
);

export const POS: React.FC<POSProps> = ({ customers, transactions, onTransactionComplete, onUpdateCustomerPoints }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // AI State
  const [aiBonus, setAiBonus] = useState<{ points: number; reason: string } | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // UI States
  const [showApproval, setShowApproval] = useState(false);
  const [pendingRedemption, setPendingRedemption] = useState(0);
  const [lastTransaction, setLastTransaction] = useState<Transaction | null>(null);
  const [notification, setNotification] = useState<{msg: string, title: string, type: 'info' | 'success' | 'warning'} | null>(null);

  const selectedCustomer = useMemo(() => 
    customers.find(c => c.id === selectedCustomerId), 
    [customers, selectedCustomerId]
  );

  // Daily Stats for Logic Check
  const customerDailyStats = useMemo(() => {
    if (!selectedCustomer) return { prints: 0 };
    const todayStr = new Date().toLocaleDateString();
    
    const printsToday = transactions
        .filter(t => t.customerName === selectedCustomer.name && new Date(t.date).toLocaleDateString() === todayStr)
        .reduce((sum, t) => {
            const printItem = t.items.find(i => i.id === 'P_PRINT');
            return sum + (printItem ? printItem.quantity : 0);
        }, 0);
        
    return { prints: printsToday };
  }, [selectedCustomer, transactions]);

  useEffect(() => {
    if (notification) {
        const timer = setTimeout(() => setNotification(null), 5000);
        return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    if (cart.length === 0) setAiBonus(null);
  }, [cart.length]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateItemQuantity = (productId: string, newQty: number) => {
    if (isNaN(newQty) || newQty < 1) return;
    setCart(prev => prev.map(item => {
      if (item.id === productId) {
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  // --- APOLLO LOGIC ENGINE ---
  const totals = useMemo(() => {
    const subTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Identify Print Item
    const printItem = cart.find(i => i.id === 'P_PRINT');
    const printQty = printItem ? printItem.quantity : 0;

    // --- APOLLO CREDIT FORMULA ---
    // 1. Base Credits: (Total Copies / 100) * 10
    const baseCredits = Math.floor(printQty / 100) * APOLLO_RULES.creditsPer100Copies;

    // 2. Bonus Credits
    let bonusCredits = 0;
    if (printQty >= 500) bonusCredits += APOLLO_RULES.bonus500;
    if (printQty >= 1000) bonusCredits += APOLLO_RULES.bonus1000;

    // AI Add-on
    const aiPoints = aiBonus ? aiBonus.points : 0;

    const totalEarnedCredits = baseCredits + bonusCredits + aiPoints;

    return { 
        subTotal, 
        totalEarnedCredits,
        printQty,
        netTotal: subTotal // Apollo model doesn't mention auto-discount, it mentions CREDIT earning.
    };
  }, [cart, aiBonus]);

  const redemptionInfo = useMemo(() => {
    if (!selectedCustomer) return { canRedeem: false, maxRedeemable: 0, reason: 'Select Customer' };
    
    // Apollo Rule: Max 20% of bill
    const maxByBillRule = Math.floor((totals.netTotal * APOLLO_RULES.maxRedeemPercent) / 100);
    const available = selectedCustomer.pointsBalance;
    const actualRedeemable = Math.min(maxByBillRule, available);

    // Apollo Rule: Min 100 credits
    if (actualRedeemable < APOLLO_RULES.minRedeemCredits) {
      return { 
        canRedeem: false, 
        maxRedeemable: 0, 
        reason: `Min ${APOLLO_RULES.minRedeemCredits} credits required` 
      };
    }

    return { 
      canRedeem: true, 
      maxRedeemable: actualRedeemable, 
      reason: 'Eligible' 
    };

  }, [totals.netTotal, selectedCustomer]);

  // --- AI HANDLER ---
  const analyzeCartWithAI = async () => {
    if (cart.length === 0) return;
    setIsAiLoading(true);
    setAiBonus(null);

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `
            Analyze this print shop cart.
            Customer: ${selectedCustomer ? selectedCustomer.name : 'Walk-in'}
            Items: ${cart.map(c => `${c.name} (${c.quantity})`).join(', ')}
            
            Reward logic:
            - High volume binding? Bonus.
            - High value items? Bonus.
            
            Return JSON: { "points": number (10-50), "reason": "short string" }
        `;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        setAiBonus(JSON.parse(response.text));
    } catch (e) { console.error(e); } 
    finally { setIsAiLoading(false); }
  };

  // --- CHECKOUT FLOW ---
  const handleCheckoutInitiation = () => {
    if (cart.length === 0) return;
    if (redemptionInfo.canRedeem) {
      setPendingRedemption(redemptionInfo.maxRedeemable);
      setShowApproval(true);
    } else {
      finalizeTransaction(0);
    }
  };

  const finalizeTransaction = (creditsUsed: number) => {
    const redeemedVal = creditsUsed * APOLLO_RULES.redemptionRate;
    const finalAmt = totals.netTotal - redeemedVal;
    
    const newTxn: Transaction = {
      id: `AP-${Math.floor(Math.random() * 10000)}`,
      billNo: `${20250 + Math.floor(Math.random() * 100)}`,
      date: new Date().toLocaleString(),
      customerName: selectedCustomer ? selectedCustomer.name : 'Walk-in Customer',
      items: [...cart],
      subTotal: totals.subTotal,
      pointsRedeemed: creditsUsed,
      redeemedValue: redeemedVal,
      finalAmount: finalAmt,
      pointsEarned: totals.totalEarnedCredits,
      balanceAfter: selectedCustomer ? (selectedCustomer.pointsBalance - creditsUsed + totals.totalEarnedCredits) : 0,
      aiPoints: aiBonus ? aiBonus.points : 0,
      aiReason: aiBonus ? aiBonus.reason : undefined
    };

    if (selectedCustomer) onUpdateCustomerPoints(selectedCustomer.id, newTxn.balanceAfter);
    onTransactionComplete(newTxn);
    checkApolloNotifications(newTxn);

    setLastTransaction(newTxn);
    setShowApproval(false);
    setCart([]);
    setAiBonus(null);
    setSelectedCustomerId('');
  };

  // --- NOTIFICATION LOGIC (APOLLO STYLE) ---
  const checkApolloNotifications = (txn: Transaction) => {
    const printItem = txn.items.find(i => i.id === 'P_PRINT');
    if (!printItem) return;
    const qty = printItem.quantity;

    // 1. 1000 Copies Offer
    if (qty >= 1000) {
        setTimeout(() => setNotification({
            type: 'success',
            title: '🎉 1000 COPIES OFFER UNLOCKED',
            msg: `SMS Sent: "Congratulations! You earned 120 Bonus Credits. Redeem now or save for later."`
        }), 800);
        return;
    }

    // 2. 500 Copies Notification
    if (qty >= 500) {
        setTimeout(() => setNotification({
            type: 'info',
            title: '500 COPIES MILESTONE',
            msg: `SMS Sent: "Thank you! You printed 500 copies. 50 Bonus Credits added."`
        }), 800);
        return;
    }

    // 3. 100 Copies / Day Alert
    if (selectedCustomer) {
        const prevPrints = customerDailyStats.prints; // Stats from *before* this txn
        const totalNow = prevPrints + qty;
        
        // If they crossed 100 boundary just now, or printed > 100 in this batch
        if (totalNow >= 100 && prevPrints < 100) {
             setTimeout(() => setNotification({
                type: 'warning',
                title: 'DAILY ALERT: 100 COPIES',
                msg: `SMS Sent: "Info: You have printed 100 copies today. Credits added to account."`
            }), 1500);
        }
    }
  };

  return (
    <div className="flex h-full gap-6 p-6 bg-slate-50 relative font-sans">
      {notification && <POSToast title={notification.title} message={notification.msg} type={notification.type} />}

      {/* LEFT: Apollo Catalog */}
      <div className="w-1/3 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100">
           <div className="flex items-center gap-2 mb-3 text-slate-800 font-bold tracking-tight">
                <Printer className="text-indigo-600" size={20} />
                <span>SERVICE MENU</span>
           </div>
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search services..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {MOCK_PRODUCTS.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(product => (
            <div key={product.id} 
              onClick={() => addToCart(product)}
              className="group p-3 rounded-xl border border-slate-100 hover:border-indigo-600 hover:bg-indigo-50/50 cursor-pointer transition-all flex justify-between items-center bg-white shadow-sm hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                 <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${product.id === 'P_PRINT' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-indigo-200 group-hover:text-indigo-700'}`}>
                    {product.id === 'P_PRINT' ? <FileText size={20}/> : <Sparkles size={18}/>}
                 </div>
                 <div>
                    <p className="font-bold text-slate-800 text-sm group-hover:text-indigo-900">{product.name}</p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">₹{product.price}.00</p>
                 </div>
              </div>
              <Plus size={18} className="text-slate-300 group-hover:text-indigo-600 transition-colors" />
            </div>
          ))}
        </div>
      </div>

      {/* MIDDLE: Bill & Progress */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col relative overflow-hidden">
        {/* Tier Progress Bar (Visual) */}
        {totals.printQty > 0 && (
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Award className="text-yellow-400" size={18} />
                    <span className="text-xs font-bold uppercase tracking-wider">Apollo Rewards Tier</span>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono">
                    <span className={totals.printQty >= 500 ? "text-green-400 font-bold" : "text-slate-500"}>500 (+{APOLLO_RULES.bonus500})</span>
                    <div className="w-24 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500" 
                            style={{ width: `${Math.min(100, (totals.printQty / 1000) * 100)}%` }}
                        ></div>
                    </div>
                    <span className={totals.printQty >= 1000 ? "text-yellow-400 font-bold" : "text-slate-500"}>1000 (+{APOLLO_RULES.bonus1000})</span>
                </div>
            </div>
        )}

        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart size={18} className="text-slate-400" /> Current Job
          </h2>
          <button
            onClick={analyzeCartWithAI}
            disabled={isAiLoading || cart.length === 0}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-all"
          >
             {isAiLoading ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14} />}
             AI Analysis
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 relative bg-slate-50/50">
          {aiBonus && (
            <div className="mb-4 p-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl shadow-lg flex items-center justify-between animate-in slide-in-from-top-2">
                <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-1.5 rounded-lg"><Gift size={16} /></div>
                    <div>
                        <p className="text-[10px] font-bold uppercase opacity-80">System Bonus</p>
                        <p className="font-bold text-sm leading-none">{aiBonus.reason}</p>
                    </div>
                </div>
                <div className="bg-white text-indigo-700 px-3 py-1 rounded-lg font-bold text-sm shadow-sm">
                    +{aiBonus.points} Cr
                </div>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
              <ShoppingCart size={48} className="mb-4 opacity-20" />
              <p className="font-medium text-sm">Start by adding print jobs</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="group flex justify-between items-center mb-3 p-3 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all">
                <div className="flex-1">
                  <h4 className="font-bold text-slate-800 text-sm">{item.name}</h4>
                  <p className="text-xs text-slate-500">₹{item.price} / unit</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center bg-slate-100 rounded-lg p-1">
                    <button onClick={() => updateItemQuantity(item.id, item.quantity - 1)} className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-md text-slate-600 transition-all font-bold">-</button>
                    <input 
                        type="number" 
                        value={item.quantity}
                        onChange={(e) => updateItemQuantity(item.id, parseInt(e.target.value) || 1)}
                        className="w-14 text-center bg-transparent font-mono font-bold text-slate-800 focus:outline-none"
                    />
                    <button onClick={() => updateItemQuantity(item.id, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-md text-slate-600 transition-all font-bold">+</button>
                  </div>
                  <div className="text-right w-20">
                    <p className="font-bold text-slate-900">₹{item.price * item.quantity}</p>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-red-500 p-2">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-200">
            <div className="flex justify-between text-sm text-slate-500 mb-2 font-mono">
                <span>Subtotal</span>
                <span>₹{totals.subTotal}</span>
            </div>
            
            <div className="flex justify-between text-sm text-indigo-600 mb-4 bg-indigo-50 p-2 rounded-lg border border-indigo-100">
                <span className="flex items-center gap-2 font-bold"><Award size={16}/> Credits Earned</span>
                <span className="font-bold">+{totals.totalEarnedCredits} Cr</span>
            </div>

            <div className="flex justify-between items-end border-t border-slate-100 pt-3">
                <span className="text-slate-500 font-medium">Total Payable</span>
                <span className="text-2xl font-bold text-slate-900">₹{totals.netTotal.toLocaleString()}</span>
            </div>
        </div>
      </div>

      {/* RIGHT: Customer & Pay */}
      <div className="w-1/3 flex flex-col gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Customer Account</h3>
            <select 
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full p-3 border border-slate-200 rounded-xl mb-4 text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-slate-50"
            >
                <option value="">-- Guest Customer --</option>
                {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
            
            {selectedCustomer ? (
                <div className="bg-slate-900 rounded-xl p-5 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-3xl opacity-20 -mr-10 -mt-10"></div>
                    <div className="relative z-10">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <p className="text-slate-400 text-xs font-bold uppercase">Credit Balance</p>
                                <p className="text-3xl font-bold tracking-tight">{selectedCustomer.pointsBalance}</p>
                            </div>
                            <div className="px-2 py-1 bg-white/10 rounded text-xs font-bold uppercase tracking-wider text-indigo-300 border border-white/10">
                                {selectedCustomer.tier}
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-3 pt-3 border-t border-white/10">
                             <div className="bg-indigo-500/20 p-2 rounded-lg"><FileText size={14} className="text-indigo-300"/></div>
                             <div>
                                 <p className="text-xs text-slate-400">Printed Today</p>
                                 <p className="font-mono font-bold text-sm">{customerDailyStats.prints} Pages</p>
                             </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="text-center py-6 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 text-sm">
                    Select customer to load<br/>Wallet & History
                </div>
            )}
        </div>

        {/* Redemption Widget */}
        {selectedCustomer && cart.length > 0 && (
            <div className={`p-5 rounded-2xl shadow-sm border-l-4 transition-all ${redemptionInfo.canRedeem ? 'bg-white border-green-500 shadow-lg' : 'bg-slate-50 border-slate-300 opacity-60'}`}>
                <div className="flex justify-between items-start mb-2">
                    <h4 className={`font-bold text-sm uppercase tracking-wide ${redemptionInfo.canRedeem ? 'text-green-600' : 'text-slate-500'}`}>
                        {redemptionInfo.canRedeem ? 'Redeemable Now' : 'Cannot Redeem'}
                    </h4>
                    {redemptionInfo.canRedeem && <Gift size={18} className="text-green-500" />}
                </div>
                
                {redemptionInfo.canRedeem ? (
                    <div>
                        <p className="text-3xl font-bold text-slate-800">₹{redemptionInfo.maxRedeemable}</p>
                        <p className="text-xs text-slate-500 mt-1">Use {redemptionInfo.maxRedeemable} credits to save</p>
                    </div>
                ) : (
                    <p className="text-sm text-slate-500">{redemptionInfo.reason}</p>
                )}
            </div>
        )}

        {/* Pay Button */}
        <button 
            disabled={cart.length === 0}
            onClick={handleCheckoutInitiation}
            className="mt-auto bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-2xl font-bold text-lg shadow-xl shadow-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between group"
        >
            <span className="flex flex-col items-start leading-none">
                <span className="text-xs opacity-70 font-normal uppercase mb-1">Total to Pay</span>
                <span>₹{totals.netTotal.toLocaleString()}</span>
            </span>
            <span className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <ChevronRight size={24} />
            </span>
        </button>
      </div>

      {/* MODALS */}
      {showApproval && selectedCustomer && (
        <CustomerApproval 
            billAmount={totals.netTotal}
            availablePoints={selectedCustomer.pointsBalance}
            maxRedeemable={pendingRedemption}
            onApprove={() => finalizeTransaction(pendingRedemption)}
            onDecline={() => finalizeTransaction(0)}
        />
      )}

      {lastTransaction && (
        <Invoice 
            transaction={lastTransaction} 
            onClose={() => setLastTransaction(null)} 
        />
      )}
    </div>
  );
};