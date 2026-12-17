export type DealerTier = 'A (Platinum)' | 'B (Gold)' | 'C (Regular)' | '';

export type BuyerCategory =
  | ''
  | 'Distributor'
  | 'System Integrator'
  | 'Retailer'
  | 'Sub-Dealer'
  | 'Corporate / End User'
  | 'Government / Institutional';

export type CallOutcome =
  | ''
  | 'Order Booked'
  | 'Payment Only'
  | 'Hot Lead / Quote Sent'
  | 'Follow-Up Needed'
  | 'Not Interested';

export interface DealerRecord {
  id: string;
  shopName: string;
  salesmanName: string;
  contactPhone: string;
  city: string;
  gstin: string;
  buyerCategory: BuyerCategory;
  dealerTier: DealerTier;
  openingOutstanding: number;
  shopLatLong: string;
  lastVisitDate: string; // ISO string
  updatedAt: string;
}

export interface CallLogRecord {
  id: string;
  shopName: string;
  salesmanName: string;
  callOutcome: CallOutcome;
  paymentCollected: number;
  followUpDate: string; // ISO string
  callNotes: string;
  nextAction: string;
  gpsLocation: string;
  createdAt: string;
}

export type ActiveFormTab = 'dealer' | 'call';
