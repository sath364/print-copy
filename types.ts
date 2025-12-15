export interface Product {
  id: string;
  name: string;
  price: number;
  category: 'general' | 'alcohol' | 'tobacco' | 'clearance' | 'service';
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  pointsBalance: number;
  tier: 'Silver' | 'Gold' | 'Platinum';
  visits: number;
}

export interface Transaction {
  id: string;
  billNo: string;
  date: string;
  customerName: string;
  items: CartItem[];
  subTotal: number;
  discount?: number; // New field for offers
  pointsRedeemed: number;
  redeemedValue: number;
  finalAmount: number;
  pointsEarned: number;
  balanceAfter: number;
  aiPoints?: number;
  aiReason?: string;
}

export interface PointRuleConfig {
  pointsPer100: number;
  bonusThreshold: number;
  bonusPoints: number;
  festivalBonus: number;
  redemptionRate: number; // 1 point = ? INR
  maxRedeemPercent: number; // 20%
  minRedeemPoints: number; // 50
}