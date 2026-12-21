'use client';

import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileText,
  IndianRupee,
  Landmark,
  MapPin,
  Minus,
  Monitor,
  MoreHorizontal,
  Package,
  Pencil,
  PhoneCall,
  Plus,
  Route,
  Save,
  Share2,
  ShoppingCart,
  Store,
  Tag,
  Target,
  Trash2,
  Truck,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  CallLogRecord,
  CallOutcome,
  OrderItem,
  PaymentMode,
} from '@/lib/types';
import {
  BUYER_CATEGORY_OPTIONS,
  CALL_OUTCOME_OPTIONS,
  DEALER_TIER_OPTIONS,
  DEFAULT_PRODUCT_CATALOG,
  DISPATCH_STATUS_OPTIONS,
  NEXT_ACTION_OPTIONS,
  STATE_CODES,
  STATE_LABELS,
  TOUR_ROUTE_OPTIONS,
  formatINR,
  formatReadableDate,
  parseItemsOrderedString,
  toDateInputValue,
} from '@/lib/seed-data';
import PhotoVerificationBlock from './PhotoVerificationBlock';

function FormBannerCard({
  icon: Icon,
  title,
  subtitle,
  centered = false,
}: {
  icon: typeof Store;
  title: string;
  subtitle: string;
  centered?: boolean;
}) {
  if (centered) {
    return (
      <div className="flex flex-col items-center text-center pt-1 pb-4 border-b border-[#E8EEF7]">
        <div className="w-12 h-12 rounded-2xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center mb-2.5">
          <Icon className="w-7 h-7 stroke-[2]" />
        </div>
        <h3 className="text-[19px] font-bold text-[#0A2E6E] leading-tight">
          {title}
        </h3>
        <p className="text-[12.5px] text-[#52698E] mt-1">{subtitle}</p>
      </div>
    );
  }
  return (
    <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
      <div className="w-11 h-11 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0 shadow-xs">
        <Icon className="w-6 h-6 stroke-[2]" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight truncate">
          {title}
        </h3>
        <p className="text-[12px] text-[#476088] leading-snug mt-0.5">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function FieldLabel({
  icon: Icon,
  label,
  required,
  htmlFor,
}: {
  icon: typeof Calendar;
  label: string;
  required?: boolean;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E] mb-1.5"
    >
      <Icon className="w-4 h-4 text-[#0A2E6E] shrink-0" />
      <span>{label}</span>
      {required && <span className="text-[#DC2626] -ml-1">*</span>}
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  1. Shop & Visit Details Form (Image 5 Middle)                             */
/* -------------------------------------------------------------------------- */

interface ShopVisitFormProps {
  formData: CallLogRecord;
  stateCode: string;
  cities: string[];
  salesmen: string[];
  onChange: (updated: CallLogRecord) => void;
  onSalesmanSelect: (name: string) => void;
  onStateCodeChange: (code: string) => void;
  onOpenShopPicker: () => void;
  onOpenSalesmanPicker: () => void;
  salesmanMobile?: string;
  lockSalesman?: boolean;
  onSave: () => void;
  errors: { shopName?: boolean; salesmanName?: boolean };
}

export function ShopVisitForm({
  formData,
  stateCode,
  cities,
  onChange,
  onStateCodeChange,
  onOpenShopPicker,
  onOpenSalesmanPicker,
  salesmanMobile,
  lockSalesman = false,
  onSave,
  errors,
}: ShopVisitFormProps) {
  return (
    <div className="space-y-4 pb-6">
      <div className="rounded-2xl border border-[#DCE6F5] bg-white p-4 space-y-4 fs-card-shadow">
        <FormBannerCard
          icon={MapPin}
          title={
            formData.visitStatus === 'planned'
              ? 'Plan New Visit'
              : 'Visit Details'
          }
          subtitle={
            formData.visitStatus === 'planned'
              ? 'Schedule a shop you need to visit'
              : 'Log a completed shop visit'
          }
          centered
        />

        {/* Visit Status Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EEF3FA]">
          <button
            type="button"
            onClick={() =>
              onChange({ ...formData, visitStatus: 'planned' })
            }
            className={`h-9 rounded-lg text-[12.5px] font-bold transition-all cursor-pointer ${
              formData.visitStatus === 'planned'
                ? 'bg-[#0B6EF3] text-white shadow-xs'
                : 'text-[#476088] hover:text-[#0A2E6E]'
            }`}
          >
            To Visit (Plan)
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({ ...formData, visitStatus: 'completed' })
            }
            className={`h-9 rounded-lg text-[12.5px] font-bold transition-all cursor-pointer ${
              formData.visitStatus !== 'planned'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-[#476088] hover:text-[#0A2E6E]'
            }`}
          >
            Visited (Done)
          </button>
        </div>

        {/* Visit Date */}
        <div>
          <FieldLabel
            icon={Calendar}
            label="Visit Date"
            required
            htmlFor="sv-visit-date"
          />
          <input
            id="sv-visit-date"
            type="date"
            value={toDateInputValue(formData.visitDate)}
            onChange={(e) => {
              if (e.target.value) {
                onChange({ ...formData, visitDate: e.target.value });
              }
            }}
            className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3] focus:ring-2 focus:ring-[#0B6EF3]/15"
          />
        </div>

        {/* Salesman Name */}
        <div>
          <FieldLabel icon={User} label="Salesman Name" required />
          <button
            type="button"
            onClick={lockSalesman ? undefined : onOpenSalesmanPicker}
            disabled={lockSalesman}
            className={`w-full h-[46px] px-3.5 rounded-xl bg-white border flex items-center justify-between text-left transition-colors cursor-pointer ${
              errors.salesmanName
                ? 'border-[#DC2626]'
                : 'border-[#CED9EA] hover:border-[#0B6EF3]'
            }`}
          >
            <span
              className={`text-[14.5px] truncate ${
                formData.salesmanName
                  ? 'text-[#0A2E6E] font-medium'
                  : 'text-[#6B80A0]'
              }`}
            >
              {formData.salesmanName || 'Select Salesman'}
            </span>
            {!lockSalesman && <ChevronRight className="w-4 h-4 text-[#52698E] rotate-90 shrink-0" />}
          </button>
          {lockSalesman && salesmanMobile && (
            <p className="mt-1.5 text-[12.5px] font-medium text-[#52698E] tabular-nums">
              Mobile: +91 {salesmanMobile}
            </p>
          )}
          {errors.salesmanName && (
            <p className="mt-1 text-[12px] text-[#DC2626]">
              Salesman name is required
            </p>
          )}
        </div>

        {/* Tour Route */}
        <div>
          <FieldLabel
            icon={Route}
            label="Tour Route"
            required
            htmlFor="sv-tour-route"
          />
          <select
            id="sv-tour-route"
            value={formData.tourRouteName}
            onChange={(e) =>
              onChange({ ...formData, tourRouteName: e.target.value })
            }
            className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
          >
            <option value="">Select Tour Route</option>
            {Array.from(
              new Set([
                ...(formData.tourRouteName ? [formData.tourRouteName] : []),
                ...TOUR_ROUTE_OPTIONS,
              ])
            ).map((route) => (
              <option key={route} value={route}>
                {route}
              </option>
            ))}
          </select>
        </div>

        {/* Shop Name */}
        <div>
          <FieldLabel icon={Store} label="Shop Name" required />
          <button
            type="button"
            onClick={onOpenShopPicker}
            className={`w-full h-[46px] px-3.5 rounded-xl bg-white border flex items-center justify-between text-left transition-colors cursor-pointer ${
              errors.shopName
                ? 'border-[#DC2626]'
                : 'border-[#CED9EA] hover:border-[#0B6EF3]'
            }`}
          >
            <span
              className={`text-[14.5px] truncate ${
                formData.shopName
                  ? 'text-[#0A2E6E] font-medium'
                  : 'text-[#6B80A0]'
              }`}
            >
              {formData.shopName || 'Enter or Select Shop Name'}
            </span>
            <ChevronRight className="w-4 h-4 text-[#52698E] rotate-90 shrink-0" />
          </button>
          {errors.shopName && (
            <p className="mt-1 text-[12px] text-[#DC2626]">
              Shop name is required
            </p>
          )}
        </div>

        {/* State & City */}
        <div>
          <FieldLabel icon={MapPin} label="State & City" required />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              aria-label="Select State"
              value={stateCode}
              onChange={(e) => onStateCodeChange(e.target.value)}
              className="h-[46px] px-3 rounded-xl bg-white border border-[#CED9EA] text-[14px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
            >
              <option value="">Select State</option>
              {STATE_CODES.map((code) => (
                <option key={code} value={code}>
                  {STATE_LABELS[code] || code}
                </option>
              ))}
            </select>
            <select
              aria-label="Select City"
              value={formData.cityDistrict}
              onChange={(e) =>
                onChange({ ...formData, cityDistrict: e.target.value })
              }
              className="h-[46px] px-3 rounded-xl bg-white border border-[#CED9EA] text-[14px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
            >
              <option value="">Select City</option>
              {Array.from(
                new Set([
                  ...(formData.cityDistrict ? [formData.cityDistrict] : []),
                  ...cities,
                ])
              ).map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dealer Type */}
        <div>
          <FieldLabel
            icon={Tag}
            label="Dealer Type"
            required
            htmlFor="sv-dealer-type"
          />
          <select
            id="sv-dealer-type"
            value={formData.dealerType}
            onChange={(e) =>
              onChange({ ...formData, dealerType: e.target.value })
            }
            className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
          >
            <option value="">Select Dealer Type</option>
            {Array.from(
              new Set([
                ...(formData.dealerType ? [formData.dealerType] : []),
                ...DEALER_TIER_OPTIONS,
                'Retailer',
                'Distributor',
              ])
            ).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        {/* Buyer Category */}
        <div>
          <FieldLabel
            icon={Users}
            label="Buyer Category"
            required
            htmlFor="sv-buyer-cat"
          />
          <select
            id="sv-buyer-cat"
            value={formData.buyerCategory}
            onChange={(e) =>
              onChange({ ...formData, buyerCategory: e.target.value })
            }
            className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
          >
            <option value="">Select Buyer Category</option>
            {Array.from(
              new Set([
                ...(formData.buyerCategory ? [formData.buyerCategory] : []),
                'General Trade',
                ...BUYER_CATEGORY_OPTIONS,
              ])
            ).map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={onSave}
        className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
      >
        <Save className="w-5 h-5" />
        <span>
          {formData.visitStatus === 'planned'
            ? 'Save Planned Visit'
            : 'Save Completed Visit'}
        </span>
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. Visit Verification Form (Image 2 Middle & Right)                       */
/* -------------------------------------------------------------------------- */

export function VisitVerificationForm({
  formData,
  onChange,
  onOpenShopPicker,
  onSave,
  onNotify,
}: {
  formData: CallLogRecord;
  onChange: (updated: CallLogRecord) => void;
  onOpenShopPicker: () => void;
  onSave: () => void;
  onNotify: (msg: string) => void;
}) {
  return (
    <div className="space-y-4 pb-6">
      <FormBannerCard
        icon={Camera}
        title="Visit Verification"
        subtitle="Capture current location and shop photo"
      />

      {/* Quick Shop selector if not yet chosen */}
      <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Store className="w-4 h-4 text-[#0B6EF3] shrink-0" />
          <span className="text-[13px] font-bold text-[#0A2E6E] truncate">
            {formData.shopName || 'No shop selected yet'}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenShopPicker}
          className="text-[12.5px] font-semibold text-[#0B6EF3] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {formData.shopName ? 'Change' : 'Select Shop'}
        </button>
      </div>

      <PhotoVerificationBlock
        gpsValue={formData.gpsLocation}
        locationLabel={
          formData.locationLabel ||
          (formData.cityDistrict
            ? `${formData.cityDistrict}${formData.stateCode ? `, ${STATE_LABELS[formData.stateCode] || formData.stateCode}` : ''}`
            : undefined)
        }
        onGpsChange={(coords, label) =>
          onChange({
            ...formData,
            gpsLocation: coords,
            locationLabel: label || formData.locationLabel,
          })
        }
        photoLabel="Take / Upload Photo"
        photoValue={formData.shopPhoto || ''}
        photoAlt={formData.shopName || 'Shop verification photo'}
        onPhotoChange={(photo) => onChange({ ...formData, shopPhoto: photo })}
        onNotify={onNotify}
      />

      <button
        type="button"
        onClick={onSave}
        className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
      >
        <CheckCircle2 className="w-5 h-5" />
        <span>Save Verification</span>
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. Order & Payment Form (Image 3 Middle)                                  */
/* -------------------------------------------------------------------------- */

const PAYMENT_CHIP_OPTIONS: Array<{
  id: string;
  label: string;
  mapsTo: PaymentMode;
  icon: typeof Banknote;
}> = [
  { id: 'Cash', label: 'Cash', mapsTo: 'Cash', icon: Banknote },
  { id: 'UPI', label: 'UPI', mapsTo: 'UPI / NEFT', icon: Wallet },
  { id: 'NEFT', label: 'NEFT', mapsTo: 'UPI / NEFT', icon: Landmark },
  { id: 'Cheque', label: 'Cheque', mapsTo: 'Cheque / PDC', icon: CreditCard },
  { id: 'Other', label: 'Credit / Other', mapsTo: 'Credit', icon: MoreHorizontal },
];

export function OrderPaymentForm({
  formData,
  onChange,
  onOpenShopPicker,
  onSave,
  initiallyShowProduct = false,
}: {
  formData: CallLogRecord;
  onChange: (updated: CallLogRecord) => void;
  onOpenShopPicker: () => void;
  onSave: () => void;
  initiallyShowProduct?: boolean;
}) {
  const [showAddProduct, setShowAddProduct] = useState(initiallyShowProduct);
  const [newProdName, setNewProdName] = useState('');
  const [newProdUnit, setNewProdUnit] = useState('Unit');
  const [newProdQty, setNewProdQty] = useState(1);
  const [newProdPrice, setNewProdPrice] = useState(0);
  const [selectedChip, setSelectedChip] = useState<string>(() => {
    if (formData.paymentMode === 'Cash') return 'Cash';
    if (formData.paymentMode === 'Cheque / PDC') return 'Cheque';
    if (formData.paymentMode === 'Credit') return 'Other';
    if (formData.paymentMode === 'UPI / NEFT') return 'UPI';
    return '';
  });

  const orderItems: OrderItem[] = useMemo(() => {
    if (formData.orderItems && formData.orderItems.length > 0) {
      return formData.orderItems;
    }
    if (formData.itemsOrdered) {
      return parseItemsOrderedString(formData.itemsOrdered);
    }
    return [];
  }, [formData.orderItems, formData.itemsOrdered]);

  const syncItems = (items: OrderItem[]) => {
    const serialized = items
      .map((i) => `${i.name} x${i.qty}`)
      .join(', ');
    const sum = items.reduce((acc, i) => acc + i.qty * i.price, 0);
    onChange({
      ...formData,
      orderItems: items,
      itemsOrdered: serialized,
      orderValuePreGst: sum,
    });
  };

  const handleQtyDelta = (id: string, delta: number) => {
    const next = orderItems.map((item) =>
      item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item
    );
    syncItems(next);
  };

  const handleRemoveItem = (id: string) => {
    const next = orderItems.filter((item) => item.id !== id);
    syncItems(next);
  };

  const handleAddProduct = () => {
    const clean = newProdName.trim();
    if (!clean) return;
    const next: OrderItem[] = [
      ...orderItems,
      {
        id: `prod-${Date.now()}`,
        name: clean,
        unit: newProdUnit.trim() || 'Unit',
        qty: Math.max(1, Number(newProdQty) || 1),
        price: Math.max(0, Number(newProdPrice) || 0),
      },
    ];
    syncItems(next);
    setNewProdName('');
    setNewProdQty(1);
    setNewProdPrice(0);
    setShowAddProduct(false);
  };

  const calculatedTotal = useMemo(() => {
    const itemsSum = orderItems.reduce((acc, i) => acc + i.qty * i.price, 0);
    return itemsSum > 0 ? itemsSum : formData.orderValuePreGst;
  }, [orderItems, formData.orderValuePreGst]);

  return (
    <div className="space-y-4 pb-6">
      <FormBannerCard
        icon={ShoppingCart}
        title="Order & Payment"
        subtitle="Add items, collect payment & track dispatch"
      />

      {/* Selected shop bar */}
      <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Store className="w-4 h-4 text-[#0B6EF3] shrink-0" />
          <span className="text-[13px] font-bold text-[#0A2E6E] truncate">
            {formData.shopName || 'Select shop for order'}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenShopPicker}
          className="text-[12.5px] font-semibold text-[#0B6EF3] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {formData.shopName ? 'Change' : 'Pick Shop'}
        </button>
      </div>

      {/* Live Demo Shown */}
      <div>
        <FieldLabel icon={Monitor} label="Live Demo Shown" required />
        <div className="grid grid-cols-2 gap-2.5">
          {(['Yes', 'No'] as const).map((opt) => {
            const active = formData.liveDemoShown === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange({ ...formData, liveDemoShown: opt })}
                className={`h-[44px] px-3.5 rounded-xl border flex items-center gap-2.5 text-[14px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EAF2FF] border-[#0B6EF3] text-[#0A2E6E]'
                    : 'bg-white border-[#CED9EA] text-[#35507D] hover:bg-[#F8FBFF]'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    active ? 'border-[#0B6EF3]' : 'border-[#8FA3C2]'
                  }`}
                >
                  {active && (
                    <span className="w-2 h-2 rounded-full bg-[#0B6EF3]" />
                  )}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Items Ordered */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E]">
            <Package className="w-4 h-4" />
            <span>Items Ordered</span>
            <span className="text-[#DC2626] -ml-1">*</span>
          </div>
          <button
            type="button"
            onClick={() => setShowAddProduct((v) => !v)}
            className="h-8 px-3 rounded-lg bg-[#0B6EF3] hover:bg-[#085AD1] text-white text-[12px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>

        {showAddProduct && (
          <div className="mb-2.5 p-3 rounded-xl bg-[#F5F8FD] border border-[#CFE0FF] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-bold text-[#0A2E6E]">
                Add Line Item
              </span>
              <button
                type="button"
                onClick={() => setShowAddProduct(false)}
                className="text-[#52698E] hover:text-[#0A2E6E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {DEFAULT_PRODUCT_CATALOG.slice(0, 4).map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setNewProdName(p.name);
                    setNewProdUnit(p.unit);
                    setNewProdPrice(p.price);
                  }}
                  className="px-2 py-1 rounded-md bg-white border border-[#DCE6F5] text-[11px] font-medium text-[#0A2E6E] hover:border-[#0B6EF3] cursor-pointer"
                >
                  {p.name} ({formatINR(p.price)})
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Product name"
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-white border border-[#CED9EA] text-[13px] text-[#0A2E6E]"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Unit"
                value={newProdUnit}
                onChange={(e) => setNewProdUnit(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-white border border-[#CED9EA] text-[13px] text-[#0A2E6E]"
              />
              <input
                type="number"
                min={1}
                placeholder="Qty"
                value={newProdQty}
                onChange={(e) => setNewProdQty(Number(e.target.value))}
                className="h-9 px-2.5 rounded-lg bg-white border border-[#CED9EA] text-[13px] text-[#0A2E6E] tabular-nums"
              />
              <input
                type="number"
                min={0}
                placeholder="Rate ₹"
                value={newProdPrice}
                onChange={(e) => setNewProdPrice(Number(e.target.value))}
                className="h-9 px-2.5 rounded-lg bg-white border border-[#CED9EA] text-[13px] text-[#0A2E6E] tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={handleAddProduct}
              className="w-full h-9 rounded-lg bg-[#0B357A] text-white text-[13px] font-semibold cursor-pointer"
            >
              Add to Order
            </button>
          </div>
        )}

        <div className="rounded-xl border border-[#DCE6F5] overflow-hidden bg-white">
          <div className="grid grid-cols-[1.4fr_auto_auto_auto] gap-2 px-3 py-2 bg-[#EAF2FF] text-[11.5px] font-bold text-[#0A2E6E]">
            <span>Product</span>
            <span className="text-center">Quantity</span>
            <span className="text-right">Total</span>
            <span className="w-6" />
          </div>

          {orderItems.length === 0 ? (
            <div className="px-3 py-5 text-center text-[12.5px] text-[#6B80A0]">
              No products added yet. Tap &ldquo;+ Add Product&rdquo; or enter order value below.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF3FA]">
              {orderItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-[1.4fr_auto_auto_auto] gap-2 items-center px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-[#0A2E6E] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#52698E] tabular-nums">
                      {item.unit}
                      {item.price > 0 ? ` · ${formatINR(item.price)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center border border-[#CED9EA] rounded-lg overflow-hidden h-7">
                    <button
                      type="button"
                      onClick={() => handleQtyDelta(item.id, -1)}
                      aria-label="Decrease quantity"
                      className="w-6 h-full flex items-center justify-center hover:bg-[#EAF2FF] text-[#0A2E6E] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-2 text-[12px] font-bold text-[#0A2E6E] tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQtyDelta(item.id, 1)}
                      aria-label="Increase quantity"
                      className="w-6 h-full flex items-center justify-center hover:bg-[#EAF2FF] text-[#0A2E6E] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-[12.5px] font-bold text-[#0A2E6E] tabular-nums text-right min-w-[56px]">
                    {item.price > 0 ? formatINR(item.qty * item.price) : '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    aria-label="Remove product"
                    className="w-6 h-6 flex items-center justify-center text-[#DC2626] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Total Bar */}
          <div className="px-3.5 py-2.5 bg-[#DFECFF] flex items-center justify-between gap-3">
            <span className="text-[13.5px] font-bold text-[#0A2E6E]">
              Order Value (Total)
            </span>
            <input
              type="number"
              min={0}
              aria-label="Order value total"
              value={calculatedTotal || ''}
              onChange={(e) =>
                onChange({
                  ...formData,
                  orderValuePreGst: Math.max(0, Number(e.target.value) || 0),
                })
              }
              placeholder="0"
              className="w-[110px] text-right text-[16px] font-extrabold text-[#0A2E6E] tabular-nums bg-transparent border-b border-[#0B6EF3]/40 focus:outline-none focus:border-[#0B6EF3]"
            />
          </div>
        </div>
      </div>

      {/* Payment Collected */}
      <div>
        <FieldLabel
          icon={IndianRupee}
          label="Payment Collected"
          required
          htmlFor="op-payment"
        />
        <div className="h-[46px] rounded-xl bg-white border border-[#CED9EA] focus-within:border-[#0B6EF3] flex items-center overflow-hidden">
          <span className="px-3.5 h-full flex items-center bg-[#F5F8FD] border-r border-[#DCE6F5] text-[15px] font-bold text-[#0A2E6E]">
            ₹
          </span>
          <input
            id="op-payment"
            type="number"
            min={0}
            value={formData.paymentCollected || ''}
            onChange={(e) =>
              onChange({
                ...formData,
                paymentCollected: Math.max(0, Number(e.target.value) || 0),
              })
            }
            placeholder="0"
            className="flex-1 h-full px-3 text-[15px] font-semibold text-[#0A2E6E] tabular-nums focus:outline-none"
          />
        </div>
      </div>

      {/* Payment Mode Chips */}
      <div>
        <FieldLabel icon={CreditCard} label="Payment Mode" required />
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_CHIP_OPTIONS.map((chip) => {
            const Icon = chip.icon;
            const active = selectedChip === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setSelectedChip(chip.id);
                  onChange({ ...formData, paymentMode: chip.mapsTo });
                }}
                className={`h-[42px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-[12.5px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0B6EF3] border-[#0B6EF3] text-white shadow-sm'
                    : 'bg-white border-[#CED9EA] text-[#0A2E6E] hover:bg-[#F5F9FF]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{chip.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dispatch Status */}
      <div>
        <FieldLabel
          icon={Truck}
          label="Dispatch Status"
          required
          htmlFor="op-dispatch"
        />
        <select
          id="op-dispatch"
          value={formData.dispatchSent || 'Pending'}
          onChange={(e) =>
            onChange({ ...formData, dispatchSent: e.target.value })
          }
          className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        >
          {Array.from(
            new Set([
              ...(formData.dispatchSent ? [formData.dispatchSent] : []),
              ...DISPATCH_STATUS_OPTIONS,
            ])
          ).map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={onSave}
        className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
      >
        <Save className="w-5 h-5" />
        <span>Save Order</span>
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. Visit Outcome & Follow-up Form (Image 4 Middle)                        */
/* -------------------------------------------------------------------------- */

const OUTCOME_RADIO_CHOICES: Array<{ label: string; value: CallOutcome }> = [
  { label: 'Order Booked (Order Received)', value: 'Order Booked' },
  { label: 'Payment Only (Payment Collected)', value: 'Payment Only' },
  { label: 'Hot Lead / Quote Sent', value: 'Hot Lead / Quote Sent' },
  { label: 'Follow-Up Needed', value: 'Follow-Up Needed' },
  { label: 'Not Interested', value: 'Not Interested' },
];

export function VisitOutcomeForm({
  formData,
  onChange,
  onOpenShopPicker,
  onSave,
  errors,
}: {
  formData: CallLogRecord;
  onChange: (updated: CallLogRecord) => void;
  onOpenShopPicker: () => void;
  onSave: () => void;
  errors: { callOutcome?: boolean };
}) {
  const notesText = formData.callNotes || '';

  return (
    <div className="space-y-4 pb-6">
      <FormBannerCard
        icon={Store}
        title="Visit Outcome & Follow-up"
        subtitle="Capture call outcome and plan next action"
      />

      <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Store className="w-4 h-4 text-[#0B6EF3] shrink-0" />
          <span className="text-[13px] font-bold text-[#0A2E6E] truncate">
            {formData.shopName || 'Select shop for outcome'}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenShopPicker}
          className="text-[12.5px] font-semibold text-[#0B6EF3] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          {formData.shopName ? 'Change' : 'Pick Shop'}
        </button>
      </div>

      {/* Call Outcome Radio Card */}
      <div>
        <FieldLabel icon={PhoneCall} label="Call Outcome" required />
        <div
          className={`rounded-2xl border overflow-hidden divide-y divide-[#E6ECF5] ${
            errors.callOutcome ? 'border-[#DC2626]' : 'border-[#CED9EA]'
          }`}
        >
          {(OUTCOME_RADIO_CHOICES.length > 0
            ? OUTCOME_RADIO_CHOICES
            : CALL_OUTCOME_OPTIONS.map((o) => ({ label: o, value: o }))
          ).map((opt) => {
            const active = formData.callOutcome === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...formData, callOutcome: opt.value })}
                className={`w-full min-h-[46px] px-4 py-2.5 flex items-center gap-3 text-left text-[14px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EAF2FF] text-[#0A2E6E]'
                    : 'bg-white text-[#2C4670] hover:bg-[#F8FBFF]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    active ? 'border-[#0B6EF3]' : 'border-[#8FA3C2]'
                  }`}
                >
                  {active && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0B6EF3]" />
                  )}
                </span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
        {errors.callOutcome && (
          <p className="mt-1 text-[12px] text-[#DC2626]">
            Please select a call outcome
          </p>
        )}
      </div>

      {/* Follow-up Date */}
      <div>
        <FieldLabel
          icon={Calendar}
          label="Follow-up Date"
          required
          htmlFor="vo-followup-date"
        />
        <input
          id="vo-followup-date"
          type="date"
          value={toDateInputValue(formData.followUpDate)}
          onChange={(e) => {
            if (e.target.value) {
              onChange({ ...formData, followUpDate: e.target.value });
            }
          }}
          className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

      {/* Next Action */}
      <div>
        <FieldLabel
          icon={Target}
          label="Next Action"
          required
          htmlFor="vo-next-action"
        />
        <select
          id="vo-next-action"
          value={formData.nextAction}
          onChange={(e) =>
            onChange({ ...formData, nextAction: e.target.value })
          }
          className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        >
          <option value="">Select Next Action</option>
          {Array.from(
            new Set([
              ...(formData.nextAction ? [formData.nextAction] : []),
              ...NEXT_ACTION_OPTIONS,
            ])
          ).map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
      </div>

      {/* Comments & Remarks */}
      <div>
        <FieldLabel
          icon={FileText}
          label="Comments & Remarks"
          htmlFor="vo-comments"
        />
        <textarea
          id="vo-comments"
          rows={3}
          maxLength={500}
          value={notesText}
          onChange={(e) => onChange({ ...formData, callNotes: e.target.value })}
          placeholder="Enter comments or remarks..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CED9EA] text-[14px] text-[#0A2E6E] placeholder:text-[#7E92B2] resize-none focus:outline-none focus:border-[#0B6EF3]"
        />
        <p className="mt-1 text-right text-[11.5px] text-[#6B80A0] tabular-nums">
          {notesText.length} / 500
        </p>
      </div>

      <button
        type="button"
        onClick={onSave}
        className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
      >
        <Save className="w-5 h-5" />
        <span>Save Outcome</span>
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. Read-Only Detail Views (Right-most phones in Images 3, 4, 5)           */
/* -------------------------------------------------------------------------- */

export function VisitDetailsView({
  record,
  mode,
  onEdit,
  onDelete,
  onShare,
  onOpenSection,
}: {
  record: CallLogRecord;
  mode: 'visit' | 'order' | 'outcome';
  onEdit: () => void;
  onDelete?: () => void;
  onShare: () => void;
  onOpenSection: (kind: 'call' | 'verification' | 'order' | 'outcome') => void;
}) {
  const cityState = [
    record.cityDistrict,
    record.stateCode ? STATE_LABELS[record.stateCode] || record.stateCode : '',
  ]
    .filter(Boolean)
    .join(', ');

  const itemCount = record.orderItems?.length
    ? record.orderItems.length
    : record.itemsOrdered
    ? record.itemsOrdered.split(',').filter((s) => s.trim()).length
    : 0;

  return (
    <div className="space-y-4 pb-6">
      {/* Header Store Card */}
      <div className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] fs-card-shadow flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
          <Store className="w-6 h-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-bold text-[#0A2E6E] truncate">
            {record.shopName || 'Unnamed Shop'}
          </h3>
          <p className="text-[12.5px] text-[#52698E] truncate">
            {cityState || record.tourRouteName || 'Field Visit'}
          </p>
        </div>
        {mode === 'order' && (
          <div className="px-2.5 py-1.5 rounded-lg bg-[#EAF2FF] border border-[#CFE0FF] text-right shrink-0">
            <p className="text-[10px] text-[#52698E] font-medium leading-none">
              Order No.
            </p>
            <p className="text-[12px] font-bold text-[#0A2E6E] tabular-nums mt-0.5">
              ORD-{record.callId.slice(0, 6).toUpperCase()}
            </p>
          </div>
        )}
      </div>

      {/* Key-Value Table Card */}
      <div className="rounded-2xl bg-white border border-[#DCE6F5] fs-card-shadow divide-y divide-[#EEF3FA] overflow-hidden">
        <DetailRow
          icon={Calendar}
          label="Visit Date"
          value={formatReadableDate(record.visitDate)}
        />
        <DetailRow
          icon={User}
          label="Salesman Name"
          value={record.salesmanName || '—'}
        />
        <DetailRow
          icon={Route}
          label="Tour Route"
          value={record.tourRouteName || '—'}
        />

        {mode === 'visit' && (
          <>
            <DetailRow
              icon={Store}
              label="Shop Name"
              value={record.shopName || '—'}
            />
            <DetailRow
              icon={MapPin}
              label="State & City"
              value={cityState || '—'}
            />
            <DetailRow
              icon={Tag}
              label="Dealer Type"
              value={record.dealerType || '—'}
            />
            <DetailRow
              icon={Users}
              label="Buyer Category"
              value={record.buyerCategory || '—'}
            />
          </>
        )}

        {mode === 'order' && (
          <>
            <DetailRow
              icon={Monitor}
              label="Live Demo Shown"
              value={
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[12px] font-bold ${
                    record.liveDemoShown === 'Yes'
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  {record.liveDemoShown || 'Not Set'}
                </span>
              }
            />
            <DetailRow
              icon={ShoppingCart}
              label="Items Ordered"
              value={
                <span className="inline-flex items-center gap-1 text-[#0A2E6E] font-semibold">
                  {itemCount > 0 ? `${itemCount} Items` : record.itemsOrdered || 'None'}
                </span>
              }
            />
            <DetailRow
              icon={IndianRupee}
              label="Order Value"
              value={
                <span className="font-bold tabular-nums">
                  {formatINR(record.orderValuePreGst)}
                </span>
              }
            />
            <DetailRow
              icon={Wallet}
              label="Payment Collected"
              value={
                <span className="font-bold tabular-nums">
                  {formatINR(record.paymentCollected)}
                </span>
              }
            />
            <DetailRow
              icon={CreditCard}
              label="Payment Mode"
              value={record.paymentMode || '—'}
            />
            <DetailRow
              icon={Truck}
              label="Dispatch Status"
              value={
                <span className="px-2.5 py-0.5 rounded-md bg-[#DBEAFE] text-[#1D4ED8] text-[12px] font-bold">
                  {record.dispatchSent || 'Pending'}
                </span>
              }
            />
          </>
        )}

        {mode === 'outcome' && (
          <>
            <DetailRow
              icon={PhoneCall}
              label="Call Outcome"
              value={
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[12px] font-bold ${
                    record.callOutcome === 'Order Booked'
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : record.callOutcome === 'Not Interested'
                      ? 'bg-[#FEE2E2] text-[#B91C1C]'
                      : 'bg-[#DBEAFE] text-[#1D4ED8]'
                  }`}
                >
                  {record.callOutcome || 'Pending'}
                </span>
              }
            />
            <DetailRow
              icon={Calendar}
              label="Follow-up Date"
              value={formatReadableDate(record.followUpDate) || '—'}
            />
            <DetailRow
              icon={Target}
              label="Next Action"
              value={record.nextAction || '—'}
            />
            <DetailRow
              icon={FileText}
              label="Comments & Remarks"
              value={record.callNotes || record.remarks || '—'}
            />
          </>
        )}
      </div>

      {/* Verification Proof Preview (if captured) */}
      {(record.shopPhoto || record.gpsLocation) && (
        <div className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] space-y-2.5">
          <p className="text-[13px] font-bold text-[#0A2E6E] flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#0B6EF3]" />
            <span>Visit Verification Proof</span>
          </p>
          {record.gpsLocation && (
            <p className="text-[12.5px] text-[#52698E] tabular-nums flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#16A34A]" />
              <span>{record.gpsLocation}</span>
            </p>
          )}
          {record.shopPhoto && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={record.shopPhoto}
              alt={`${record.shopName} verification`}
              className="w-full h-[150px] object-cover rounded-xl border border-[#E1E8F3]"
            />
          )}
        </div>
      )}

      {/* Quick step pills to jump between Visit -> Verify -> Order -> Outcome */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            { id: 'call', label: 'Visit' },
            { id: 'verification', label: 'Verify' },
            { id: 'order', label: 'Order' },
            { id: 'outcome', label: 'Outcome' },
          ] as const
        ).map((step) => (
          <button
            key={step.id}
            type="button"
            onClick={() => onOpenSection(step.id)}
            className="h-9 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[12px] font-semibold text-[#0A2E6E] cursor-pointer transition-colors"
          >
            {step.label}
          </button>
        ))}
      </div>

      {/* Bottom Share & Edit Buttons */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={onShare}
          className="h-[48px] rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0A2E6E] text-[15px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Share2 className="w-4 h-4" />
          <span>Share</span>
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="h-[48px] rounded-xl bg-[#0B357A] hover:bg-[#082860] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-colors"
        >
          <Pencil className="w-4 h-4" />
          <span>Edit</span>
        </button>
      </div>

      {onDelete && (<button
        type="button"
        onClick={onDelete}
        className="w-full h-10 rounded-xl text-[13px] font-semibold text-[#DC2626] hover:bg-[#FEE2E2] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
      >
        <Trash2 className="w-4 h-4" />
        <span>Delete Record</span>
      </button>)}
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Calendar;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="px-4 py-3 flex items-start gap-3">
      <div className="flex items-center gap-2.5 w-[44%] shrink-0 text-[13px] font-bold text-[#0A2E6E]">
        <Icon className="w-4 h-4 text-[#0A2E6E] shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      <div className="flex-1 min-w-0 text-[13.5px] font-medium text-[#273E63] break-words">
        {value}
      </div>
    </div>
  );
}
