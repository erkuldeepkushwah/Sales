'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Calendar,
  Camera,
  Check,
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
import RouteGeoPicker, { buildGoogleMapsRouteUrl } from './RouteGeoPicker';
import { FOLLOW_UP_STATUSES, followUpDay, getFollowUpStatus } from '@/lib/follow-ups';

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
  dealerGeo?: string;
  onChange: (updated: CallLogRecord) => void;
  onSalesmanSelect: (name: string) => void;
  onStateCodeChange: (code: string) => void;
  onOpenShopPicker: () => void;
  onOpenSalesmanPicker: () => void;
  salesmanMobile?: string;
  lockSalesman?: boolean;
  onSave: () => void;
  onNotify?: (msg: string) => void;
  errors: { shopName?: boolean; salesmanName?: boolean };
}

export function ShopVisitForm({
  formData,
  stateCode,
  cities,
  dealerGeo,
  onChange,
  onStateCodeChange,
  onOpenShopPicker,
  onOpenSalesmanPicker,
  salesmanMobile,
  lockSalesman = false,
  onSave,
  onNotify,
  errors,
}: ShopVisitFormProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const isVerified = Boolean(formData.gpsLocation && formData.shopPhoto);
  const effectiveConverted: 'Yes' | 'No' | '' =
    formData.converted ||
    (formData.callOutcome === 'Order Booked' || formData.orderValuePreGst > 0
      ? 'Yes'
      : '');
  const cityStateLabel = [
    formData.cityDistrict,
    stateCode ? STATE_LABELS[stateCode] || stateCode : '',
  ]
    .filter(Boolean)
    .join(', ');

  const handleNextFromStep1 = () => {
    if (!formData.shopName.trim()) {
      onNotify?.('Please select Dealer / Shop.');
      return;
    }
    if (!formData.salesmanName.trim()) {
      onNotify?.('Please select Salesman Name.');
      return;
    }
    setStep(2);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Compact 4-Step Indicator (matching ExpenseWizardForm) */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            { n: 1, label: 'Visit' },
            { n: 2, label: 'Route' },
            { n: 3, label: 'Order' },
            { n: 4, label: 'Verify' },
          ] as const
        ).map((s) => {
          const active = step === s.n;
          const done = step > s.n;
          return (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n)}
              className={`h-8 rounded-lg text-[11.5px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                active
                  ? 'bg-[#0B6EF3] text-white shadow-xs'
                  : done
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#F0F5FC] text-[#52698E]'
              }`}
            >
              {done ? <Check className="w-3.5 h-3.5" /> : <span>{s.n}.</span>}
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* STEP 1: Visit & Dealer Details */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                {formData.visitStatus === 'planned'
                  ? 'Plan Visit & Dealer Details'
                  : 'Visit & Dealer Details'}
              </h3>
              <p className="text-[12px] text-[#476088]">
                Visit ID, date, dealer, state &amp; city
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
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

            {/* 1. Visit ID & 2. Date */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel icon={FileText} label="Visit ID" htmlFor="sv-visit-id" />
                <input
                  id="sv-visit-id"
                  type="text"
                  readOnly
                  value={formData.callId || 'Auto'}
                  className="w-full h-[46px] px-3 rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] text-[13.5px] font-bold text-[#0A2E6E] tabular-nums focus:outline-none"
                />
              </div>
              <div>
                <FieldLabel
                  icon={Calendar}
                  label="Date"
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
                  className="w-full h-[46px] px-3 rounded-xl bg-white border border-[#CED9EA] text-[13.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3] focus:ring-2 focus:ring-[#0B6EF3]/15"
                />
              </div>
            </div>

            {/* 3. Dealer / Shop */}
            <div>
              <FieldLabel icon={Store} label="Dealer / Shop" required />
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
                  {formData.shopName || 'Select Dealer / Shop'}
                </span>
                <ChevronRight className="w-4 h-4 text-[#52698E] rotate-90 shrink-0" />
              </button>
              {errors.shopName && (
                <p className="mt-1 text-[12px] text-[#DC2626]">
                  Dealer / Shop name is required
                </p>
              )}
            </div>

            {/* Salesman Name */}
            <div>
              <FieldLabel icon={User} label="Salesman Name" required />
              <button
                type="button"
                onClick={lockSalesman ? undefined : onOpenSalesmanPicker}
                disabled={lockSalesman}
                className={`w-full h-[44px] px-3.5 rounded-xl bg-white border flex items-center justify-between text-left transition-colors cursor-pointer disabled:bg-[#F5F8FD] disabled:cursor-default ${
                  errors.salesmanName
                    ? 'border-[#DC2626]'
                    : 'border-[#CED9EA] hover:border-[#0B6EF3]'
                }`}
              >
                <span
                  className={`text-[14px] truncate ${
                    formData.salesmanName
                      ? 'text-[#0A2E6E] font-medium'
                      : 'text-[#6B80A0]'
                  }`}
                >
                  {formData.salesmanName || 'Select Salesman'}
                </span>
                {!lockSalesman && (
                  <ChevronRight className="w-4 h-4 text-[#52698E] rotate-90 shrink-0" />
                )}
              </button>
              {lockSalesman && salesmanMobile && (
                <p className="mt-1 text-[12px] font-medium text-[#52698E] tabular-nums">
                  Mobile: +91 {salesmanMobile}
                </p>
              )}
              {errors.salesmanName && (
                <p className="mt-1 text-[12px] text-[#DC2626]">
                  Salesman name is required
                </p>
              )}
            </div>

            {/* 4. State and City */}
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

            {/* Dealer Type & Buyer Category */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel
                  icon={Tag}
                  label="Dealer Type"
                  htmlFor="sv-dealer-type"
                />
                <select
                  id="sv-dealer-type"
                  value={formData.dealerType}
                  onChange={(e) =>
                    onChange({ ...formData, dealerType: e.target.value })
                  }
                  className="w-full h-[42px] px-2.5 rounded-xl bg-white border border-[#CED9EA] text-[13.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
                >
                  <option value="">Select</option>
                  {Array.from(
                    new Set([
                      ...(formData.dealerType ? [formData.dealerType] : []),
                      ...DEALER_TIER_OPTIONS,
                      'Retailer',
                      'Distributor',
                      'New',
                    ])
                  ).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel
                  icon={Users}
                  label="Buyer Category"
                  htmlFor="sv-buyer-cat"
                />
                <select
                  id="sv-buyer-cat"
                  value={formData.buyerCategory}
                  onChange={(e) =>
                    onChange({ ...formData, buyerCategory: e.target.value })
                  }
                  className="w-full h-[42px] px-2.5 rounded-xl bg-white border border-[#CED9EA] text-[13.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
                >
                  <option value="">Select</option>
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
          </div>

          <button
            type="button"
            onClick={handleNextFromStep1}
            className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
          >
            <span>Next: Route &amp; Distance</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 2: Route, Geo Code & Distance (KM) */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <Route className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Route &amp; Distance Details
              </h3>
              <p className="text-[12px] text-[#476088]">
                Select From / To geo codes &amp; distance (KM)
              </p>
            </div>
          </div>

          <RouteGeoPicker
            routeFrom={formData.routeFrom || ''}
            routeFromGeo={formData.routeFromGeo || ''}
            routeTo={formData.routeTo || formData.shopName || ''}
            routeToGeo={formData.routeToGeo || ''}
            distanceKm={formData.distanceKm ?? null}
            dealerGeo={dealerGeo}
            dealerName={formData.shopName}
            onNotify={onNotify}
            onChange={(patch) => {
              const nextFrom = patch.routeFrom ?? formData.routeFrom ?? '';
              const nextTo = patch.routeTo ?? formData.routeTo ?? '';
              const autoRouteName =
                nextFrom.trim() && nextTo.trim()
                  ? `${nextFrom.trim()} → ${nextTo.trim()}`
                  : formData.tourRouteName;
              onChange({
                ...formData,
                ...patch,
                tourRouteName: autoRouteName,
              });
            }}
          />

          {/* Live Total Distance Green Bar (matching ExpenseWizardForm Step 3) */}
          <div className="px-4 py-3 rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] flex items-center justify-between">
            <span className="text-[14.5px] font-bold text-[#0A2E6E]">
              Total Distance
            </span>
            <span className="text-[17px] font-extrabold text-[#166534] tabular-nums">
              {formData.distanceKm != null ? `${formData.distanceKm} KM` : '0 KM'}
            </span>
          </div>

          <div>
            <FieldLabel
              icon={Route}
              label="Tour Route Name"
              htmlFor="sv-tour-route"
            />
            <select
              id="sv-tour-route"
              value={formData.tourRouteName}
              onChange={(e) =>
                onChange({ ...formData, tourRouteName: e.target.value })
              }
              className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
            >
              <option value="">Select Tour Route (optional)</option>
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

          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-[50px] px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0A2E6E] text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
            >
              <span>Next: Outcome &amp; Order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Follow-up, Converted, Live Demo, Outcome, Order & Collection */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                Outcome, Order &amp; Collection
              </h3>
              <p className="text-[12px] text-[#476088]">
                Follow-up, converted, demo, order &amp; collection
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            {/* Follow-up Date */}
            <div>
              <FieldLabel
                icon={Calendar}
                label="Follow-up Date"
                htmlFor="sv-followup-date"
              />
              <input
                id="sv-followup-date"
                type="date"
                value={followUpDay(formData.followUpDate)}
                min={toDateInputValue(formData.visitDate) || undefined}
                onChange={(e) =>
                  onChange({
                    ...formData,
                    followUpDate: e.target.value,
                    followUpStatus:
                      formData.followUpStatus ||
                      (e.target.value ? 'Pending' : undefined),
                  })
                }
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
              />
            </div>

            {/* Converted (Yes / No) & Live Demo (Yes / No) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel icon={CheckCircle2} label="Converted" />
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as const).map((opt) => {
                    const active = effectiveConverted === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onChange({ ...formData, converted: opt })}
                        className={`h-[44px] rounded-xl border text-[13.5px] font-bold transition-colors cursor-pointer ${
                          active
                            ? opt === 'Yes'
                              ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                              : 'bg-[#FEE2E2] border-[#DC2626] text-[#B91C1C]'
                            : 'bg-white border-[#CED9EA] text-[#35507D] hover:bg-[#F8FBFF]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <FieldLabel icon={Monitor} label="Live Demo" />
                <div className="grid grid-cols-2 gap-2">
                  {(['Yes', 'No'] as const).map((opt) => {
                    const active = formData.liveDemoShown === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          onChange({ ...formData, liveDemoShown: opt })
                        }
                        className={`h-[44px] rounded-xl border text-[13.5px] font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EAF2FF] border-[#0B6EF3] text-[#0A2E6E]'
                            : 'bg-white border-[#CED9EA] text-[#35507D] hover:bg-[#F8FBFF]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Outcome */}
            <div>
              <FieldLabel
                icon={PhoneCall}
                label="Outcome"
                htmlFor="sv-outcome"
              />
              <select
                id="sv-outcome"
                value={formData.callOutcome}
                onChange={(e) => {
                  const nextOutcome = e.target.value as CallOutcome;
                  onChange({
                    ...formData,
                    callOutcome: nextOutcome,
                    ...(nextOutcome === 'Order Booked' && !formData.converted
                      ? { converted: 'Yes' }
                      : {}),
                  });
                }}
                className="w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
              >
                <option value="">Select Outcome</option>
                {OUTCOME_RADIO_CHOICES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Order Value (₹) & Collection (₹) */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel
                  icon={IndianRupee}
                  label="Order Value (₹)"
                  htmlFor="sv-order-value"
                />
                <div className="h-[46px] rounded-xl bg-white border border-[#CED9EA] focus-within:border-[#0B6EF3] flex items-center overflow-hidden">
                  <span className="px-2.5 h-full flex items-center bg-[#F5F8FD] border-r border-[#DCE6F5] text-[14px] font-bold text-[#0A2E6E]">
                    ₹
                  </span>
                  <input
                    id="sv-order-value"
                    type="number"
                    min={0}
                    value={formData.orderValuePreGst || ''}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value) || 0);
                      onChange({
                        ...formData,
                        orderValuePreGst: val,
                        ...(val > 0 && !formData.converted
                          ? { converted: 'Yes' }
                          : {}),
                      });
                    }}
                    placeholder="0"
                    className="flex-1 min-w-0 h-full px-2.5 text-[14.5px] font-bold text-[#0A2E6E] tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <FieldLabel
                  icon={Wallet}
                  label="Collection (₹)"
                  htmlFor="sv-collection"
                />
                <div className="h-[46px] rounded-xl bg-white border border-[#CED9EA] focus-within:border-[#0B6EF3] flex items-center overflow-hidden">
                  <span className="px-2.5 h-full flex items-center bg-[#F5F8FD] border-r border-[#DCE6F5] text-[14px] font-bold text-[#0A2E6E]">
                    ₹
                  </span>
                  <input
                    id="sv-collection"
                    type="number"
                    min={0}
                    value={formData.paymentCollected || ''}
                    onChange={(e) =>
                      onChange({
                        ...formData,
                        paymentCollected: Math.max(
                          0,
                          Number(e.target.value) || 0
                        ),
                      })
                    }
                    placeholder="0"
                    className="flex-1 min-w-0 h-full px-2.5 text-[14.5px] font-bold text-[#0A2E6E] tabular-nums focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Warm Amber Summary Bar (matching ExpenseWizardForm Step 2) */}
            <div className="px-4 py-3 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] font-bold text-[#92400E] uppercase tracking-wide">
                  Order Value
                </p>
                <p className="text-[18px] font-extrabold text-[#0A2E6E] tabular-nums">
                  {formatINR(formData.orderValuePreGst)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold text-[#92400E] uppercase tracking-wide">
                  Collection
                </p>
                <p className="text-[18px] font-extrabold text-[#15803D] tabular-nums">
                  {formatINR(formData.paymentCollected)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-[50px] px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0A2E6E] text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
            >
              <span>Next: Verification</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Verification (GPS & Photo) + Summary + Save */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="px-3.5 py-3 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[16px] font-bold text-[#0A2E6E] leading-tight">
                  Visit Verification
                </h3>
                <p className="text-[12px] text-[#476088]">
                  Capture GPS location &amp; shop photo
                </p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                isVerified
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : formData.gpsLocation || formData.shopPhoto
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'bg-white text-[#475569] border border-[#CFE0FF]'
              }`}
            >
              {isVerified
                ? 'Verified'
                : formData.gpsLocation || formData.shopPhoto
                ? 'Partial'
                : 'Pending'}
            </span>
          </div>

          <PhotoVerificationBlock
            gpsValue={formData.gpsLocation}
            locationLabel={
              formData.locationLabel || cityStateLabel || undefined
            }
            onGpsChange={(coords, label) =>
              onChange({
                ...formData,
                gpsLocation: coords,
                locationLabel: label || formData.locationLabel,
              })
            }
            photoLabel="Take / Upload Shop Photo"
            photoValue={formData.shopPhoto || ''}
            photoAlt={formData.shopName || 'Shop verification photo'}
            onPhotoChange={(photo) =>
              onChange({ ...formData, shopPhoto: photo })
            }
            onNotify={onNotify || (() => {})}
            requiredGps={false}
            requiredPhoto={false}
          />

          {/* Remarks / Notes */}
          <div>
            <FieldLabel
              icon={FileText}
              label="Remarks / Notes"
              htmlFor="sv-final-notes"
            />
            <textarea
              id="sv-final-notes"
              rows={2}
              maxLength={200}
              value={formData.callNotes || ''}
              onChange={(e) =>
                onChange({ ...formData, callNotes: e.target.value })
              }
              placeholder="e.g. Dealer agreed to review quote next week."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CED9EA] text-[14px] text-[#0A2E6E] resize-none focus:outline-none focus:border-[#0B6EF3]"
            />
            <p className="mt-1 text-right text-[11.5px] text-[#6B80A0] tabular-nums">
              {(formData.callNotes || '').length} / 200
            </p>
          </div>

          {/* Quick Review Summary Card */}
          <div className="p-3.5 rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] space-y-1.5 text-[12.5px]">
            <p className="font-bold text-[#0A2E6E] mb-1">Visit Summary</p>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Visit ID / Date</span>
              <span className="font-semibold text-[#0A2E6E] tabular-nums">
                #{formData.callId || 'Auto'} · {formatReadableDate(formData.visitDate)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Dealer / City</span>
              <span className="font-semibold text-[#0A2E6E] truncate max-w-[60%]">
                {formData.shopName || '—'}
                {cityStateLabel ? ` (${cityStateLabel})` : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Distance</span>
              <span className="font-semibold text-[#0A2E6E] tabular-nums">
                {formData.distanceKm != null ? `${formData.distanceKm} KM` : '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Outcome / Converted</span>
              <span className="font-semibold text-[#0A2E6E]">
                {formData.callOutcome || '—'} · {effectiveConverted || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#52698E]">Order / Collection</span>
              <span className="font-bold text-[#0A2E6E] tabular-nums">
                {formatINR(formData.orderValuePreGst)} / {formatINR(formData.paymentCollected)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-[50px] px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0A2E6E] text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={onSave}
              className="h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all"
            >
              <Save className="w-5 h-5" />
              <span>
                {formData.visitStatus === 'planned'
                  ? 'Save Planned Visit'
                  : 'Save Completed Visit'}
              </span>
            </button>
          </div>
        </div>
      )}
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
  linkedVisit = false,
  allowShopChange = true,
  onStartNewVisit,
}: {
  formData: CallLogRecord;
  onChange: (updated: CallLogRecord) => void;
  onOpenShopPicker: () => void;
  onSave: () => void;
  errors: { callOutcome?: boolean };
  linkedVisit?: boolean;
  allowShopChange?: boolean;
  onStartNewVisit?: () => void;
}) {
  const inputClass = "w-full h-[46px] px-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]";
  return (
    <div className="space-y-4 pb-6">
      <FormBannerCard icon={Calendar} title="Follow-up" subtitle="Schedule and track the next dealer action" />

      <div>
        <FieldLabel icon={FileText} label="Visit ID" htmlFor="vo-visit-id" />
        <input id="vo-visit-id" value={formData.callId} readOnly className={inputClass + " bg-[#F5F8FD] tabular-nums"} />
        <div className="flex items-center justify-between mt-1 gap-2">
          <span className="text-[12px] text-[#52698E]">{linkedVisit ? 'Linked to existing visit' : 'Automatically generated'}</span>
          {onStartNewVisit && linkedVisit && (
            <button type="button" onClick={onStartNewVisit} className="text-[12px] font-semibold text-[#0B6EF3] cursor-pointer">Use new Visit ID</button>
          )}
        </div>
      </div>

      <div>
        <FieldLabel icon={Store} label="Dealer / Shop" required />
        <button
          type="button"
          onClick={onOpenShopPicker}
          disabled={!allowShopChange}
          className={inputClass + " flex items-center justify-between gap-2 text-left disabled:bg-[#F5F8FD] cursor-pointer disabled:cursor-default"}
        >
          <span className="truncate">{formData.shopName || 'Select Dealer / Shop'}</span>
          {allowShopChange && <ChevronRight className="w-4 h-4 shrink-0 text-[#0B6EF3]" />}
        </button>
      </div>

      <div>
        <FieldLabel icon={PhoneCall} label="Call Outcome" required htmlFor="vo-outcome" />
        <select id="vo-outcome" value={formData.callOutcome}
          onChange={(e) => onChange({ ...formData, callOutcome: e.target.value as CallOutcome })}
          className={inputClass + (errors.callOutcome ? " border-[#DC2626]" : "")}>
          <option value="">Select Call Outcome</option>
          {OUTCOME_RADIO_CHOICES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        {errors.callOutcome && <p className="mt-1 text-[12px] text-[#DC2626]">Please select a call outcome</p>}
      </div>

      <div>
        <FieldLabel icon={Calendar} label="Visit Date" required htmlFor="vo-visit-date" />
        <input id="vo-visit-date" type="date" value={followUpDay(formData.visitDate)} readOnly={linkedVisit && Boolean(followUpDay(formData.visitDate))}
          onChange={(e) => onChange({ ...formData, visitDate: e.target.value })}
          className={inputClass + (linkedVisit ? " bg-[#F5F8FD]" : "")} />
      </div>

      <div>
        <FieldLabel icon={Calendar} label="Due Date" required htmlFor="vo-followup-date" />
        <input id="vo-followup-date" type="date" value={followUpDay(formData.followUpDate)}
          min={followUpDay(formData.visitDate) || undefined}
          onChange={(e) => onChange({ ...formData, followUpDate: e.target.value, followUpStatus: formData.followUpStatus || 'Pending' })}
          className={inputClass} />
      </div>

      <div>
        <FieldLabel icon={Target} label="Next Action" required htmlFor="vo-next-action" />
        <select id="vo-next-action" value={formData.nextAction}
          onChange={(e) => onChange({ ...formData, nextAction: e.target.value })}
          className={inputClass}>
          <option value="">Select Next Action</option>
          {Array.from(new Set([...(formData.nextAction ? [formData.nextAction] : []), ...NEXT_ACTION_OPTIONS])).map((act) => (
            <option key={act} value={act}>{act}</option>
          ))}
        </select>
      </div>

      <div>
        <FieldLabel icon={CheckCircle2} label="Status" required htmlFor="vo-status" />
        <select id="vo-status" value={getFollowUpStatus(formData) || 'Pending'}
          onChange={(e) => onChange({ ...formData, followUpStatus: e.target.value as CallLogRecord['followUpStatus'] })}
          className={inputClass}>
          {FOLLOW_UP_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      </div>

      <button type="button" onClick={onSave}
        className="w-full h-[50px] rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.99] text-white text-[15.5px] font-bold flex items-center justify-center gap-2 fs-cta-shadow cursor-pointer transition-all">
        <Save className="w-5 h-5" />
        <span>Save Follow-up</span>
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
          icon={FileText}
          label="Visit ID"
          value={<span className="font-bold tabular-nums">{record.callId || '—'}</span>}
        />
        <DetailRow
          icon={Calendar}
          label="Date"
          value={formatReadableDate(record.visitDate)}
        />
        <DetailRow
          icon={Store}
          label="Dealer / Shop"
          value={record.shopName || '—'}
        />
        <DetailRow
          icon={MapPin}
          label="State & City"
          value={cityState || '—'}
        />
        <DetailRow
          icon={User}
          label="Salesman"
          value={record.salesmanName || '—'}
        />

        {mode === 'visit' && (
          <>
            <DetailRow
              icon={Route}
              label="Route From → To"
              value={
                <div className="space-y-1">
                  <p className="font-semibold text-[#0A2E6E]">
                    {record.routeFrom || record.routeTo
                      ? `${record.routeFrom || 'Start'} → ${record.routeTo || 'Destination'}`
                      : record.tourRouteName || '—'}
                  </p>
                  {(record.routeFromGeo || record.routeToGeo) && (
                    <p className="text-[11.5px] text-[#52698E] tabular-nums">
                      {record.routeFromGeo ? `From: ${record.routeFromGeo}` : ''}
                      {record.routeFromGeo && record.routeToGeo ? ' · ' : ''}
                      {record.routeToGeo ? `To: ${record.routeToGeo}` : ''}
                    </p>
                  )}
                  {(record.routeFromGeo || record.routeToGeo || record.routeFrom || record.routeTo) && (
                    <a
                      href={buildGoogleMapsRouteUrl(
                        record.routeFromGeo || record.routeFrom,
                        record.routeToGeo || record.routeTo
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#0B6EF3] hover:underline"
                    >
                      Open route in Google Maps
                    </a>
                  )}
                </div>
              }
            />
            <DetailRow
              icon={Route}
              label="Distance (KM)"
              value={
                <span className="font-bold tabular-nums">
                  {record.distanceKm != null ? `${record.distanceKm} KM` : '—'}
                </span>
              }
            />
            <DetailRow
              icon={Calendar}
              label="Follow-up Date"
              value={followUpDay(record.followUpDate) ? formatReadableDate(record.followUpDate) : '—'}
            />
            <DetailRow
              icon={CheckCircle2}
              label="Converted"
              value={
                (() => {
                  const conv =
                    record.converted ||
                    (record.callOutcome === 'Order Booked' || record.orderValuePreGst > 0
                      ? 'Yes'
                      : 'No');
                  return (
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[12px] font-bold ${
                        conv === 'Yes'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {conv}
                    </span>
                  );
                })()
              }
            />
            <DetailRow
              icon={Monitor}
              label="Live Demo"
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
              icon={PhoneCall}
              label="Outcome"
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
              icon={IndianRupee}
              label="Order Value (₹)"
              value={
                <span className="font-bold tabular-nums">
                  {formatINR(record.orderValuePreGst)}
                </span>
              }
            />
            <DetailRow
              icon={Wallet}
              label="Collection (₹)"
              value={
                <span className="font-bold tabular-nums">
                  {formatINR(record.paymentCollected)}
                </span>
              }
            />
            <DetailRow
              icon={Camera}
              label="Verification"
              value={
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[12px] font-bold ${
                    record.gpsLocation && record.shopPhoto
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : record.gpsLocation || record.shopPhoto
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  {record.gpsLocation && record.shopPhoto
                    ? 'Verified'
                    : record.gpsLocation || record.shopPhoto
                    ? 'Partial'
                    : 'Pending'}
                </span>
              }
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
              label="Due Date"
              value={followUpDay(record.followUpDate) ? formatReadableDate(record.followUpDate) : '—'}
            />
            <DetailRow icon={CheckCircle2} label="Follow-up Status" value={getFollowUpStatus(record) || '—'} />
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
