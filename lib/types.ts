export type DealerTier = 'A (Platinum)' | 'B (Gold)' | 'C (Regular)' | '';

export type StateCode = 'MP' | 'CG' | 'UP' | 'RJ' | 'MH' | 'DL' | '';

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

export type FollowUpStatus = 'Pending' | 'Completed' | 'Cancelled';

export type PaymentMode =
  | ''
  | 'UPI / NEFT'
  | 'Cheque / PDC'
  | 'Cash'
  | 'Credit';

export type ExpenseCategory =
  | ''
  | 'Travel / Fuel'
  | 'Food / DA'
  | 'Lodging'
  | 'Courier / Misc';

export interface DealerRecord {
  id: string;
  dealerId: string;
  shopName: string;
  contactPerson: string;
  address: string;
  stateCode: StateCode;
  cityDistrict: string;
  salesmanName: string;
  salesmanMobile?: string;
  contactPhone: string;
  gstin: string;
  buyerCategory: BuyerCategory;
  dealerTier: DealerTier;
  openingOutstanding: number;
  shopLatLong: string;
  shopPhoto?: string;
  locationLabel?: string;
  verifiedAt?: string;
  lastVisitDate: string; // ISO string
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  name: string;
  unit: string;
  qty: number;
  price: number;
}

export interface ExpenseLineItem {
  id: string;
  category: Exclude<ExpenseCategory, ''>;
  amount: number;
  fuelExpense?: number;
  hotelName?: string;
  stayNights?: number;
  description?: string;
}

export interface CallLogRecord {
  id: string;
  callId: string;
  visitDate: string; // ISO date string
  tourRouteName: string;
  routeFrom?: string;
  routeFromGeo?: string;
  routeTo?: string;
  routeToGeo?: string;
  distanceKm?: number | null;
  converted?: 'Yes' | 'No' | '';
  stateCode?: string;
  shopName: string;
  salesmanName: string;
  salesmanMobile?: string;
  cityDistrict: string;
  dealerType: string;
  buyerCategory: string;
  liveDemoShown: 'Yes' | 'No' | '';
  itemsOrdered: string;
  orderItems?: OrderItem[];
  orderValuePreGst: number;
  paymentCollected: number;
  callOutcome: CallOutcome;
  paymentMode: PaymentMode;
  followUpDate: string; // ISO string
  followUpStatus?: FollowUpStatus;
  callNotes: string;
  nextAction: string;
  gpsLocation: string;
  locationLabel?: string;
  shopPhoto?: string; // Compressed JPEG data URL, stored with the D1 call record
  verifiedAt?: string;
  remarks?: string;
  dispatchSent?: string;
  visitStatus?: 'planned' | 'completed';
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  expenseId: string;
  salesmanName: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  tourRouteName?: string;
  routeFrom?: string;
  routeFromGeo?: string;
  routeTo?: string;
  routeToGeo?: string;
  distanceKm?: number | null;
  stateCode?: string;
  odoStartKm?: number | null;
  odoEndKm?: number | null;
  fuelExpense?: number;
  hotelFoodExpense?: number;
  hotelName?: string;
  stayNights?: number;
  items?: ExpenseLineItem[];
  odoBillPhoto?: string;
  gpsCheckIn?: string;
  locationLabel?: string;
  remarks: string;
  isDraft?: boolean;
  createdAt: string;
}

export type PrimarySection = 'dealers' | 'visits' | 'expenses' | 'assistant';
export type ActiveFormKind =
  | 'dealer'
  | 'call'
  | 'verification'
  | 'order'
  | 'outcome'
  | 'expense';

export type BottomTabId = 'home' | 'dealers' | 'visits' | 'products' | 'reports' | 'profile' | 'admin';
export type HomeHubTheme =
  | 'shop'
  | 'visit'
  | 'verification'
  | 'product'
  | 'order'
  | 'outcome'
  | 'expense';

export type AdminSection =
  | 'dashboard'
  | 'users'
  | 'salesmen'
  | 'dealers'
  | 'targets'
  | 'reports-hub'
  | 'sales-overview'
  | 'state-performance'
  | 'salesman-performance'
  | 'daily-visit'
  | 'new-dealer'
  | 'live-demo'
  | 'order-report'
  | 'collection-report'
  | 'expense-report'
  | 'travel-distance'
  | 'followup-report'
  | 'download-reports'
  | 'settings'
  | 'profile';

