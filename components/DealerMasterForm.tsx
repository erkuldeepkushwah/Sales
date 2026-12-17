'use client';

import React, { useRef, useState } from 'react';
import { Calendar, ChevronDown, MapPin, Minus, Plus } from 'lucide-react';
import { BuyerCategory, DealerRecord, DealerTier } from '@/lib/types';
import {
  BUYER_CATEGORY_OPTIONS,
  DEALER_TIER_OPTIONS,
  formatAppSheetDateTime,
  toDatetimeLocalValue,
} from '@/lib/seed-data';

interface DealerMasterFormProps {
  formData: DealerRecord;
  onChange: (updated: DealerRecord) => void;
  onOpenShopPicker: () => void;
  onOpenSalesmanPicker: () => void;
  onNotify: (message: string) => void;
  validationErrors: { shopName?: boolean; openingOutstanding?: boolean };
}

export default function DealerMasterForm({
  formData,
  onChange,
  onOpenShopPicker,
  onOpenSalesmanPicker,
  onNotify,
  validationErrors,
}: DealerMasterFormProps) {
  const [outstandingInput, setOutstandingInput] = useState<string>(
    formData.openingOutstanding.toFixed(2)
  );
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const [locating, setLocating] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const displayedOutstanding = isEditingAmount
    ? outstandingInput
    : formData.openingOutstanding.toFixed(2);

  const handleStepAmount = (delta: number) => {
    const next = Math.max(0, Number((formData.openingOutstanding + delta).toFixed(2)));
    setOutstandingInput(next.toFixed(2));
    onChange({ ...formData, openingOutstanding: next });
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      const fallback = '22.7196, 75.8577';
      onChange({ ...formData, shopLatLong: fallback });
      onNotify('Location captured from regional preset (GPS unavailable).');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        onChange({ ...formData, shopLatLong: coords });
        setLocating(false);
        onNotify('GPS coordinates captured.');
      },
      () => {
        const fallback = '22.7196, 75.8577';
        onChange({ ...formData, shopLatLong: fallback });
        setLocating(false);
        onNotify('Location permission blocked — filled Indore coordinates.');
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleOpenDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback to focus/click
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div className="space-y-5">
      {/* Shop_Name Picker */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Shop_Name<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <button
          type="button"
          onClick={onOpenShopPicker}
          className={`w-full h-[48px] px-3.5 bg-white border rounded-[4px] flex items-center justify-between text-left transition-colors ${
            validationErrors.shopName
              ? 'border-[#D93025]'
              : 'border-[#C4C7CC] hover:border-[#80868B] focus:outline-none focus:border-[#2B73C7]'
          }`}
        >
          <span
            className={`text-[15.5px] truncate pr-2 ${
              formData.shopName ? 'text-[#202124]' : 'text-[#757575]'
            }`}
          >
            {formData.shopName || 'Select Shop_Name'}
          </span>
          <ChevronDown className="w-4 h-4 text-[#5F6368] shrink-0 fill-[#5F6368]" />
        </button>
        {validationErrors.shopName && (
          <p className="mt-1 text-[12.5px] text-[#D93025]">Shop_Name is required</p>
        )}
      </div>

      {/* Salesman_Name Picker */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Salesman_Name
        </label>
        <button
          type="button"
          onClick={onOpenSalesmanPicker}
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] hover:border-[#80868B] rounded-[4px] flex items-center justify-between text-left focus:outline-none focus:border-[#2B73C7] transition-colors"
        >
          <span
            className={`text-[15.5px] truncate pr-2 ${
              formData.salesmanName ? 'text-[#202124]' : 'text-[#757575]'
            }`}
          >
            {formData.salesmanName || 'Select Salesman_Name'}
          </span>
          <ChevronDown className="w-4 h-4 text-[#5F6368] shrink-0 fill-[#5F6368]" />
        </button>
      </div>

      {/* GSTIN */}
      <div>
        <label
          htmlFor="field-gstin"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          GSTIN
        </label>
        <input
          id="field-gstin"
          type="text"
          maxLength={15}
          value={formData.gstin}
          onChange={(e) =>
            onChange({ ...formData, gstin: e.target.value.toUpperCase() })
          }
          placeholder=""
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] font-mono tracking-wide focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Buyer_Category */}
      <div>
        <label
          htmlFor="field-buyer-category"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Buyer_Category
        </label>
        <div className="relative">
          <select
            id="field-buyer-category"
            value={formData.buyerCategory}
            onChange={(e) =>
              onChange({
                ...formData,
                buyerCategory: e.target.value as BuyerCategory,
              })
            }
            className="w-full h-[48px] pl-3.5 pr-10 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] appearance-none focus:outline-none focus:border-[#2B73C7] transition-colors cursor-pointer"
          >
            <option value=""></option>
            {BUYER_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center">
            <svg
              width="10"
              height="6"
              viewBox="0 0 10 6"
              fill="none"
              aria-hidden="true"
            >
              <path d="M0 0.5L5 5.5L10 0.5H0Z" fill="#5F6368" />
            </svg>
          </span>
        </div>
      </div>

      {/* Dealer_Tier */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Dealer_Tier
        </label>
        <div className="grid grid-cols-3 gap-2">
          {DEALER_TIER_OPTIONS.map((tier) => {
            const isSelected = formData.dealerTier === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() =>
                  onChange({
                    ...formData,
                    dealerTier: (isSelected ? '' : tier) as DealerTier,
                  })
                }
                className={`h-[48px] px-2 rounded-[4px] border text-[14.5px] transition-colors whitespace-nowrap truncate ${
                  isSelected
                    ? 'bg-[#EBF3FC] border-[#2B73C7] text-[#1E5AA8] font-medium'
                    : 'bg-[#F5F6F7] border-[#E2E4E8] text-[#3C4043] hover:bg-[#ECEEF1]'
                }`}
              >
                {tier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Opening_Outstanding* */}
      <div>
        <label
          htmlFor="field-opening-outstanding"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Opening_Outstanding<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <div
          className={`w-full h-[48px] bg-white border rounded-[4px] flex items-center overflow-hidden transition-colors ${
            validationErrors.openingOutstanding
              ? 'border-[#D93025]'
              : 'border-[#C4C7CC] focus-within:border-[#2B73C7]'
          }`}
        >
          <input
            id="field-opening-outstanding"
            type="number"
            step="0.01"
            min="0"
            value={displayedOutstanding}
            onFocus={() => {
              setIsEditingAmount(true);
              setOutstandingInput(
                formData.openingOutstanding === 0
                  ? ''
                  : String(formData.openingOutstanding)
              );
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setOutstandingInput(raw);
              const parsed = parseFloat(raw);
              onChange({
                ...formData,
                openingOutstanding: Number.isNaN(parsed) ? 0 : Math.max(0, parsed),
              });
            }}
            onBlur={() => {
              setIsEditingAmount(false);
              setOutstandingInput(formData.openingOutstanding.toFixed(2));
            }}
            placeholder="0.00"
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => handleStepAmount(-100)}
            aria-label="Decrease Opening Outstanding"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0"
          >
            <Minus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
          <button
            type="button"
            onClick={() => handleStepAmount(100)}
            aria-label="Increase Opening Outstanding"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0 mr-0.5"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
        </div>
      </div>

      {/* Shop_LatLong */}
      <div>
        <label
          htmlFor="field-shop-latlong"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Shop_LatLong
        </label>
        <div className="w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <input
            id="field-shop-latlong"
            type="text"
            value={formData.shopLatLong}
            onChange={(e) =>
              onChange({ ...formData, shopLatLong: e.target.value })
            }
            placeholder=""
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCaptureLocation}
            disabled={locating}
            aria-label="Capture GPS location"
            title="Capture current GPS coordinates"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <MapPin
              className={`w-[19px] h-[19px] fill-current ${
                locating ? 'animate-pulse text-[#2B73C7]' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Last_Visit_Date */}
      <div>
        <label
          htmlFor="field-last-visit-date"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Last_Visit_Date
        </label>
        <div className="relative w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <input
            id="field-last-visit-date"
            type="text"
            readOnly
            onClick={handleOpenDatePicker}
            value={formatAppSheetDateTime(formData.lastVisitDate)}
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={handleOpenDatePicker}
            aria-label="Select Last Visit Date"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <Calendar className="w-[19px] h-[19px]" />
          </button>
          <input
            ref={dateInputRef}
            type="datetime-local"
            value={toDatetimeLocalValue(formData.lastVisitDate)}
            onChange={(e) => {
              if (e.target.value) {
                onChange({ ...formData, lastVisitDate: e.target.value });
              }
            }}
            aria-hidden="true"
            tabIndex={-1}
            className="sr-only"
          />
        </div>
      </div>

      {/* Shop_Phone & City (compact trailing fields) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div>
          <label
            htmlFor="field-contact-phone"
            className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
          >
            Shop_Phone
          </label>
          <input
            id="field-contact-phone"
            type="tel"
            value={formData.contactPhone}
            onChange={(e) =>
              onChange({ ...formData, contactPhone: e.target.value })
            }
            placeholder="10-digit mobile"
            className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] tabular-nums placeholder:text-[#9AA0A6] focus:outline-none focus:border-[#2B73C7] transition-colors"
          />
        </div>
        <div>
          <label
            htmlFor="field-city"
            className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
          >
            City
          </label>
          <input
            id="field-city"
            type="text"
            value={formData.city}
            onChange={(e) => onChange({ ...formData, city: e.target.value })}
            placeholder="e.g. Indore"
            className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] placeholder:text-[#9AA0A6] focus:outline-none focus:border-[#2B73C7] transition-colors"
          />
        </div>
      </div>
    </div>
  );
}
