'use client';

import React, { useRef, useState } from 'react';
import { Calendar, ChevronDown, MapPin, Minus, Plus } from 'lucide-react';
import { CallLogRecord } from '@/lib/types';
import { formatAppSheetDateTime, toDatetimeLocalValue } from '@/lib/seed-data';

interface CallLogFormProps {
  formData: CallLogRecord;
  onChange: (updated: CallLogRecord) => void;
  onOpenShopPicker: () => void;
  onOpenSalesmanPicker: () => void;
  onOpenOutcomePicker: () => void;
  onNotify: (message: string) => void;
  validationErrors: {
    shopName?: boolean;
    salesmanName?: boolean;
    callOutcome?: boolean;
  };
}

export default function CallLogForm({
  formData,
  onChange,
  onOpenShopPicker,
  onOpenSalesmanPicker,
  onOpenOutcomePicker,
  onNotify,
  validationErrors,
}: CallLogFormProps) {
  const [amountInput, setAmountInput] = useState<string>(
    formData.paymentCollected.toFixed(2)
  );
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const [locating, setLocating] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const displayedAmount = isEditingAmount
    ? amountInput
    : formData.paymentCollected.toFixed(2);

  const handleStepAmount = (delta: number) => {
    const next = Math.max(0, Number((formData.paymentCollected + delta).toFixed(2)));
    setAmountInput(next.toFixed(2));
    onChange({ ...formData, paymentCollected: next });
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      const fallback = '22.7196, 75.8577';
      onChange({ ...formData, gpsLocation: fallback });
      onNotify('Location captured from regional preset.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        onChange({ ...formData, gpsLocation: coords });
        setLocating(false);
        onNotify('GPS coordinates captured.');
      },
      () => {
        const fallback = '22.7196, 75.8577';
        onChange({ ...formData, gpsLocation: fallback });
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
        // Fallback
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
          Salesman_Name<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <button
          type="button"
          onClick={onOpenSalesmanPicker}
          className={`w-full h-[48px] px-3.5 bg-white border rounded-[4px] flex items-center justify-between text-left transition-colors ${
            validationErrors.salesmanName
              ? 'border-[#D93025]'
              : 'border-[#C4C7CC] hover:border-[#80868B] focus:outline-none focus:border-[#2B73C7]'
          }`}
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
        {validationErrors.salesmanName && (
          <p className="mt-1 text-[12.5px] text-[#D93025]">Salesman_Name is required</p>
        )}
      </div>

      {/* Call_Outcome Picker */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Call_Outcome<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <button
          type="button"
          onClick={onOpenOutcomePicker}
          className={`w-full h-[48px] px-3.5 bg-white border rounded-[4px] flex items-center justify-between text-left transition-colors ${
            validationErrors.callOutcome
              ? 'border-[#D93025]'
              : 'border-[#C4C7CC] hover:border-[#80868B] focus:outline-none focus:border-[#2B73C7]'
          }`}
        >
          <span
            className={`text-[15.5px] truncate pr-2 ${
              formData.callOutcome ? 'text-[#202124]' : 'text-[#757575]'
            }`}
          >
            {formData.callOutcome || 'Select Call_Outcome'}
          </span>
          <ChevronDown className="w-4 h-4 text-[#5F6368] shrink-0 fill-[#5F6368]" />
        </button>
        {validationErrors.callOutcome && (
          <p className="mt-1 text-[12.5px] text-[#D93025]">Call_Outcome is required</p>
        )}
      </div>

      {/* Payment_Collected */}
      <div>
        <label
          htmlFor="field-payment-collected"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Payment_Collected
        </label>
        <div className="w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <input
            id="field-payment-collected"
            type="number"
            step="0.01"
            min="0"
            value={displayedAmount}
            onFocus={() => {
              setIsEditingAmount(true);
              setAmountInput(
                formData.paymentCollected === 0 ? '' : String(formData.paymentCollected)
              );
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setAmountInput(raw);
              const parsed = parseFloat(raw);
              onChange({
                ...formData,
                paymentCollected: Number.isNaN(parsed) ? 0 : Math.max(0, parsed),
              });
            }}
            onBlur={() => {
              setIsEditingAmount(false);
              setAmountInput(formData.paymentCollected.toFixed(2));
            }}
            placeholder="0.00"
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => handleStepAmount(-500)}
            aria-label="Decrease Payment Collected"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0"
          >
            <Minus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
          <button
            type="button"
            onClick={() => handleStepAmount(500)}
            aria-label="Increase Payment Collected"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0 mr-0.5"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
        </div>
      </div>

      {/* Follow_Up_Date */}
      <div>
        <label
          htmlFor="field-follow-up-date"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Follow_Up_Date
        </label>
        <div className="relative w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <input
            id="field-follow-up-date"
            type="text"
            readOnly
            onClick={handleOpenDatePicker}
            value={formatAppSheetDateTime(formData.followUpDate)}
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={handleOpenDatePicker}
            aria-label="Select Follow Up Date"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <Calendar className="w-[19px] h-[19px]" />
          </button>
          <input
            ref={dateInputRef}
            type="datetime-local"
            value={toDatetimeLocalValue(formData.followUpDate)}
            onChange={(e) => {
              if (e.target.value) {
                onChange({ ...formData, followUpDate: e.target.value });
              }
            }}
            aria-hidden="true"
            tabIndex={-1}
            className="sr-only"
          />
        </div>
      </div>

      {/* Call_Notes */}
      <div>
        <label
          htmlFor="field-call-notes"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Call_Notes
        </label>
        <textarea
          id="field-call-notes"
          rows={3}
          value={formData.callNotes}
          onChange={(e) => onChange({ ...formData, callNotes: e.target.value })}
          placeholder="Order details, stock requirement, or remarks"
          className="w-full px-3.5 py-2.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15px] text-[#202124] placeholder:text-[#9AA0A6] focus:outline-none focus:border-[#2B73C7] transition-colors resize-none"
        />
      </div>

      {/* Next_Action */}
      <div>
        <label
          htmlFor="field-next-action"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Next_Action
        </label>
        <input
          id="field-next-action"
          type="text"
          value={formData.nextAction}
          onChange={(e) => onChange({ ...formData, nextAction: e.target.value })}
          placeholder="e.g. Share proforma invoice"
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] placeholder:text-[#9AA0A6] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Geo_Location */}
      <div>
        <label
          htmlFor="field-call-gps"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Geo_Location
        </label>
        <div className="w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <input
            id="field-call-gps"
            type="text"
            value={formData.gpsLocation}
            onChange={(e) =>
              onChange({ ...formData, gpsLocation: e.target.value })
            }
            placeholder=""
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCaptureLocation}
            disabled={locating}
            aria-label="Capture GPS location"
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
    </div>
  );
}
