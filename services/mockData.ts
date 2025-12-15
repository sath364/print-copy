import { Customer, Product, Transaction } from '../types';

export const MOCK_CUSTOMERS: Customer[] = [
  { id: 'C001', name: 'Rajesh Enterprises', mobile: '9876543210', pointsBalance: 250, tier: 'Gold', visits: 12 },
  { id: 'C002', name: 'Student Union', mobile: '9988776655', pointsBalance: 40, tier: 'Silver', visits: 3 },
  { id: 'C003', name: 'Legal Associates', mobile: '9123456789', pointsBalance: 800, tier: 'Platinum', visits: 25 },
];

export const MOCK_PRODUCTS: Product[] = [
  { id: 'P_PRINT', name: 'A4 Photocopy (B&W)', price: 2, category: 'service' },
  { id: 'P_COLOR', name: 'A4 Color Print', price: 10, category: 'service' },
  { id: 'P_BIND', name: 'Spiral Binding', price: 40, category: 'service' },
  { id: 'P_LAM', name: 'Lamination (A4)', price: 20, category: 'service' },
  { id: 'P001', name: 'A4 Paper Ream (500 sheets)', price: 280, category: 'general' },
  { id: 'P002', name: 'File Folder', price: 15, category: 'general' },
  { id: 'P003', name: 'Pen Drive 32GB', price: 450, category: 'general' },
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'TXN-001',
    billNo: '10250',
    date: '2025-10-25 10:30 AM',
    customerName: 'Rajesh Enterprises',
    items: [],
    subTotal: 2000,
    pointsRedeemed: 0,
    redeemedValue: 0,
    finalAmount: 2000,
    pointsEarned: 120,
    balanceAfter: 250
  }
];