import React from 'react';
import { Customer, Transaction } from '../types';
import { Users, TrendingUp, AlertCircle, Coins } from 'lucide-react';

interface DashboardProps {
  customers: Customer[];
  transactions: Transaction[];
}

export const Dashboard: React.FC<DashboardProps> = ({ customers, transactions }) => {
  const totalLiability = customers.reduce((acc, c) => acc + c.pointsBalance, 0);
  const totalSales = transactions.reduce((acc, t) => acc + t.finalAmount, 0);
  const pointsRedeemedToday = transactions.reduce((acc, t) => acc + t.pointsRedeemed, 0);
  
  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Business Overview</h2>
        <span className="text-sm text-gray-500">Last updated: Just now</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Points Liability</p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalLiability.toLocaleString()} pts</h3>
            </div>
            <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
              <AlertCircle size={20} />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">Pending value: ₹{totalLiability.toLocaleString()}</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500">Today's Sales</p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">₹{totalSales.toLocaleString()}</h3>
            </div>
            <div className="p-2 bg-green-100 rounded-lg text-green-600">
              <TrendingUp size={20} />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">{transactions.length} transactions processed</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500">Points Redeemed Today</p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">{pointsRedeemedToday}</h3>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
              <Coins size={20} />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">Customers saved ₹{pointsRedeemedToday}</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Customers</p>
              <h3 className="text-2xl font-bold text-gray-900 mt-1">{customers.length}</h3>
            </div>
            <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
              <Users size={20} />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">Active database</p>
        </div>
      </div>

      {/* Recent Ledger */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Recent Transactions (Audit Log)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-6 py-3 font-medium">Txn ID</th>
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-6 py-3 font-medium">Bill Amt</th>
                <th className="px-6 py-3 font-medium">Points Used</th>
                <th className="px-6 py-3 font-medium">Points Earned</th>
                <th className="px-6 py-3 font-medium text-right">Final Amt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {transactions.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-xs text-gray-500">{t.billNo}</td>
                  <td className="px-6 py-3 font-medium text-gray-900">{t.customerName}</td>
                  <td className="px-6 py-3">₹{t.subTotal}</td>
                  <td className="px-6 py-3 text-red-600">{t.pointsRedeemed > 0 ? `-${t.pointsRedeemed}` : '-'}</td>
                  <td className="px-6 py-3 text-green-600">+{t.pointsEarned}</td>
                  <td className="px-6 py-3 text-right font-bold">₹{t.finalAmount}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-400">No transactions yet today.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};