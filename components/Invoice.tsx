import React from 'react';
import { Transaction } from '../types';
import { Printer } from 'lucide-react';

interface InvoiceProps {
  transaction: Transaction;
  onClose: () => void;
}

export const Invoice: React.FC<InvoiceProps> = ({ transaction, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-lg shadow-2xl max-w-sm w-full overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Actions */}
        <div className="bg-slate-100 p-3 border-b flex justify-between items-center no-print">
          <span className="font-bold text-slate-700 flex items-center gap-2 text-sm">
            <Printer size={16} /> Print Preview
          </span>
          <button 
            onClick={onClose}
            className="text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded transition-colors"
          >
            CLOSE
          </button>
        </div>

        {/* APOLLO RECEIPT FORMAT */}
        <div className="p-8 overflow-y-auto font-mono text-sm leading-relaxed bg-white text-black">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold tracking-wider border-b-2 border-black inline-block pb-1 mb-2">APOLLO PRINT SERVICES</h1>
            <p className="text-[10px] uppercase tracking-wide">Premium Digital Printing & Binding</p>
            <p className="text-[10px]">Chennai • Ph: 98765-43210</p>
          </div>

          <div className="flex justify-between text-xs mb-1">
            <span>BILL NO : <strong>{transaction.billNo}</strong></span>
          </div>
          <div className="flex justify-between text-xs mb-4">
            <span>DATE    : {transaction.date}</span>
          </div>

          <div className="border-t border-black mb-2"></div>

          <table className="w-full text-left mb-2 text-xs">
            <thead>
              <tr className="uppercase">
                <th className="py-1">Description</th>
                <th className="py-1 text-center">Qty</th>
                <th className="py-1 text-right">Amt</th>
              </tr>
            </thead>
            <tbody>
              {transaction.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-1 pr-2 truncate max-w-[120px]">{item.name}</td>
                  <td className="py-1 text-center">{item.quantity}</td>
                  <td className="py-1 text-right">₹{item.price * item.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-black mb-2"></div>

          <div className="flex justify-between font-bold text-sm mb-1">
            <span>TOTAL BILL</span>
            <span>₹{transaction.subTotal}</span>
          </div>

          {transaction.pointsRedeemed > 0 && (
            <div className="flex justify-between text-xs mb-1">
              <span>CREDITS USED ({transaction.pointsRedeemed})</span>
              <span>-₹{transaction.redeemedValue}</span>
            </div>
          )}

          <div className="flex justify-between font-bold text-lg mt-3 pt-2 border-t-2 border-black border-dashed">
            <span>NET PAYABLE</span>
            <span>₹{transaction.finalAmount}</span>
          </div>

          {/* APOLLO CREDIT SECTION */}
          <div className="mt-6 pt-3 border-t border-gray-300">
            <p className="text-center font-bold text-xs uppercase mb-2 border border-black rounded p-1">Customer Credit Account</p>
            
            <div className="grid grid-cols-2 gap-y-1 text-xs">
               <span>Credits Earned:</span>
               <span className="text-right font-bold">+{transaction.pointsEarned}</span>
               
               {transaction.aiPoints && transaction.aiPoints > 0 && (
                   <>
                    <span className="italic pl-2">↳ Bonus Included:</span>
                    <span className="text-right italic">({transaction.aiPoints})</span>
                   </>
               )}

               <span className="mt-1 font-bold">CREDIT BALANCE:</span>
               <span className="text-right font-bold mt-1 text-sm">{transaction.balanceAfter}</span>
            </div>
          </div>

          <div className="mt-6 text-center text-[10px] space-y-1 opacity-80">
            <p>* 1 Credit = ₹1 | Max redeem 20%</p>
            <p>* Credits valid for 180 days</p>
            <p className="font-bold mt-3 text-xs">*** THANK YOU ***</p>
          </div>
        </div>
        
        <div className="p-4 border-t no-print bg-slate-50">
            <button 
                onClick={() => window.print()}
                className="w-full bg-slate-900 hover:bg-black text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors uppercase tracking-widest text-xs"
            >
                <Printer size={16} /> Print Receipt
            </button>
        </div>
      </div>
    </div>
  );
};