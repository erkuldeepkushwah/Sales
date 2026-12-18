'use client';

import React, { useRef, useState } from 'react';
import { Calendar, Camera, Image as ImageIcon, MapPin, Minus, Plus, Trash2 } from 'lucide-react';
import { CallLogRecord } from '@/lib/types';
import {
  formatAppSheetDate,
  formatAppSheetDateTime,
  toDateInputValue,
  toDatetimeLocalValue,
} from '@/lib/seed-data';

interface CallLogFormProps {
  formData: CallLogRecord;
  stateCode: string;
  onStateCodeChange: (code: string) => void;
  onChange: (updated: CallLogRecord) => void;
  onOpenShopPicker: () => void;
  onOpenSalesmanPicker: () => void;
  onOpenOutcomePicker: () => void;
  onOpenPaymentModePicker: () => void;
  onNotify: (message: string) => void;
  validationErrors: {
    shopName?: boolean;
    salesmanName?: boolean;
    callOutcome?: boolean;
  };
}

const STATE_LIST = ['MP', 'CG', 'UP', 'RJ', 'MH', 'DL'];

export default function CallLogForm({
  formData,
  stateCode,
  onStateCodeChange,
  onChange,
  onOpenShopPicker,
  onOpenSalesmanPicker,
  onOpenOutcomePicker,
  onOpenPaymentModePicker,
  onNotify,
  validationErrors,
}: CallLogFormProps) {
  const [orderInput, setOrderInput] = useState<string>(
    formData.orderValuePreGst.toFixed(2)
  );
  const [isEditingOrder, setIsEditingOrder] = useState(false);

  const [paymentInput, setPaymentInput] = useState<string>(
    formData.paymentCollected.toFixed(2)
  );
  const [isEditingPayment, setIsEditingPayment] = useState(false);
  const [locating, setLocating] = useState(false);

  const visitDateRef = useRef<HTMLInputElement>(null);
  const followUpRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const handlePhoto = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select an image.');
      return;
    }
    setProcessingPhoto(true);
    try {
      const photo = await new Promise<string>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          const scale = Math.min(1, 900 / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Canvas unavailable'));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          let data = canvas.toDataURL('image/jpeg', 0.7);
          if (data.length > 180_000) data = canvas.toDataURL('image/jpeg', 0.4);
          if (data.length > 180_000) return reject(new Error('Image too large'));
          resolve(data);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('Cannot read image'));
        };
        img.src = url;
      });
      onChange({ ...formData, shopPhoto: photo });
      onNotify('Shop photo selected. Save the form to keep it.');
    } catch {
      onNotify('Could not process photo. Try a smaller image.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const displayedOrderValue = isEditingOrder
    ? orderInput
    : formData.orderValuePreGst.toFixed(2);

  const displayedPayment = isEditingPayment
    ? paymentInput
    : formData.paymentCollected.toFixed(2);

  const handleStepOrder = (delta: number) => {
    const next = Math.max(
      0,
      Number((formData.orderValuePreGst + delta).toFixed(2))
    );
    setOrderInput(next.toFixed(2));
    onChange({ ...formData, orderValuePreGst: next });
  };

  const handleStepPayment = (delta: number) => {
    const next = Math.max(
      0,
      Number((formData.paymentCollected + delta).toFixed(2))
    );
    setPaymentInput(next.toFixed(2));
    onChange({ ...formData, paymentCollected: next });
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      onNotify('Location is unavailable on this device. Enter coordinates manually.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(
          6
        )}, ${pos.coords.longitude.toFixed(6)}`;
        onChange({ ...formData, gpsLocation: coords });
        setLocating(false);
        onNotify('GPS coordinates captured.');
      },
      () => {
        setLocating(false);
        onNotify('Location permission was denied or timed out. Enter coordinates manually.');
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const openPicker = (el: HTMLInputElement | null) => {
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
      {/* Call_ID* */}
      <div>
        <label
          htmlFor="call-field-id"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Call_ID<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <input
          id="call-field-id"
          type="text"
          readOnly
          value={formData.callId}
          className="w-full h-[48px] px-3.5 bg-[#FAFAFA] border border-[#E2E4E8] rounded-[4px] text-[15.5px] text-[#757575] tabular-nums focus:outline-none"
        />
      </div>

      {/* Visit_Date* */}
      <div>
        <label
          htmlFor="call-visit-date"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Visit_Date<span className="text-[#2B73C7] ml-0.5">*</span>
        </label>
        <div className="relative w-full h-[48px] bg-[#FAFAFA] border border-[#E2E4E8] rounded-[4px] flex items-center overflow-hidden">
          <input
            id="call-visit-date"
            type="text"
            readOnly
            onClick={() => openPicker(visitDateRef.current)}
            value={formatAppSheetDate(formData.visitDate)}
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#757575] tabular-nums bg-transparent focus:outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={() => openPicker(visitDateRef.current)}
            aria-label="Select Visit Date"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] transition-colors shrink-0"
          >
            <Calendar className="w-[19px] h-[19px]" />
          </button>
          <input
            ref={visitDateRef}
            type="date"
            value={toDateInputValue(formData.visitDate)}
            onChange={(e) => {
              if (e.target.value) {
                onChange({ ...formData, visitDate: e.target.value });
              }
            }}
            aria-hidden="true"
            tabIndex={-1}
            className="sr-only"
          />
        </div>
      </div>

      {/* Tour_Route_Name */}
      <div>
        <label
          htmlFor="call-tour-route"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Tour_Route_Name
        </label>
        <input
          id="call-tour-route"
          type="text"
          value={formData.tourRouteName}
          onChange={(e) =>
            onChange({ ...formData, tourRouteName: e.target.value })
          }
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Salesman_Name Picker */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Salesman_Name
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
            {formData.salesmanName || ''}
          </span>
          <CaretDown />
        </button>
        {validationErrors.salesmanName && (
          <p className="mt-1 text-[12.5px] text-[#D93025]">
            Salesman_Name is required
          </p>
        )}
      </div>

      {/* Shop_Name Picker */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Shop_Name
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
            {formData.shopName || ''}
          </span>
          <CaretDown />
        </button>
        {validationErrors.shopName && (
          <p className="mt-1 text-[12.5px] text-[#D93025]">
            Shop_Name is required
          </p>
        )}
      </div>

      {/* State_Code */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          State_Code
        </label>
        <div className="grid grid-cols-6 gap-2">
          {STATE_LIST.map((code) => {
            const isSelected = stateCode === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onStateCodeChange(isSelected ? '' : code)}
                className={`h-[48px] rounded-[4px] border text-[15px] transition-colors ${
                  isSelected
                    ? 'bg-[#EBF3FC] border-[#2B73C7] text-[#1E5AA8] font-medium'
                    : 'bg-[#F5F6F7] border-[#E2E4E8] text-[#3C4043] hover:bg-[#ECEEF1]'
                }`}
              >
                {code}
              </button>
            );
          })}
        </div>
      </div>

      {/* City_District */}
      <div>
        <label
          htmlFor="call-city-district"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          City_District
        </label>
        <input
          id="call-city-district"
          type="text"
          value={formData.cityDistrict}
          onChange={(e) =>
            onChange({
              ...formData,
              cityDistrict: e.target.value.toUpperCase(),
            })
          }
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Dealer_Type */}
      <div>
        <label
          htmlFor="call-dealer-type"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Dealer_Type
        </label>
        <input
          id="call-dealer-type"
          type="text"
          value={formData.dealerType}
          onChange={(e) =>
            onChange({ ...formData, dealerType: e.target.value })
          }
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Buyer_Category */}
      <div>
        <label
          htmlFor="call-buyer-category"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Buyer_Category
        </label>
        <input
          id="call-buyer-category"
          type="text"
          value={formData.buyerCategory}
          onChange={(e) =>
            onChange({ ...formData, buyerCategory: e.target.value })
          }
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Live_Demo_Shown (Yes / No) */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Live_Demo_Shown
        </label>
        <div className="grid grid-cols-2 gap-3">
          {(['Yes', 'No'] as const).map((opt) => {
            const isSelected = formData.liveDemoShown === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() =>
                  onChange({
                    ...formData,
                    liveDemoShown: isSelected ? '' : opt,
                  })
                }
                className={`h-[48px] rounded-[4px] border text-[15.5px] transition-colors ${
                  isSelected
                    ? 'bg-[#EBF3FC] border-[#2B73C7] text-[#1E5AA8] font-medium'
                    : 'bg-[#F5F6F7] border-[#E2E4E8] text-[#3C4043] hover:bg-[#ECEEF1]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Items_Ordered */}
      <div>
        <label
          htmlFor="call-items-ordered"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Items_Ordered
        </label>
        <input
          id="call-items-ordered"
          type="text"
          value={formData.itemsOrdered}
          onChange={(e) =>
            onChange({ ...formData, itemsOrdered: e.target.value })
          }
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
        />
      </div>

      {/* Order_Value_PreGST */}
      <div>
        <label
          htmlFor="call-order-value"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Order_Value_PreGST
        </label>
        <div className="w-full h-[48px] bg-white border border-[#C4C7CC] focus-within:border-[#2B73C7] rounded-[4px] flex items-center overflow-hidden transition-colors">
          <span className="pl-3.5 pr-1.5 text-[15.5px] text-[#202124] select-none">
            ₹
          </span>
          <input
            id="call-order-value"
            type="number"
            step="0.01"
            min="0"
            value={displayedOrderValue}
            onFocus={() => {
              setIsEditingOrder(true);
              setOrderInput(
                formData.orderValuePreGst === 0
                  ? ''
                  : String(formData.orderValuePreGst)
              );
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setOrderInput(raw);
              const parsed = parseFloat(raw);
              onChange({
                ...formData,
                orderValuePreGst: Number.isNaN(parsed)
                  ? 0
                  : Math.max(0, parsed),
              });
            }}
            onBlur={() => {
              setIsEditingOrder(false);
              setOrderInput(formData.orderValuePreGst.toFixed(2));
            }}
            placeholder="0.00"
            className="flex-1 h-full pr-2 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => handleStepOrder(-500)}
            aria-label="Decrease Order Value"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0"
          >
            <Minus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
          <button
            type="button"
            onClick={() => handleStepOrder(500)}
            aria-label="Increase Order Value"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0 mr-0.5"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
        </div>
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
          <span className="pl-3.5 pr-1.5 text-[15.5px] text-[#202124] select-none">
            ₹
          </span>
          <input
            id="field-payment-collected"
            type="number"
            step="0.01"
            min="0"
            value={displayedPayment}
            onFocus={() => {
              setIsEditingPayment(true);
              setPaymentInput(
                formData.paymentCollected === 0
                  ? ''
                  : String(formData.paymentCollected)
              );
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setPaymentInput(raw);
              const parsed = parseFloat(raw);
              onChange({
                ...formData,
                paymentCollected: Number.isNaN(parsed)
                  ? 0
                  : Math.max(0, parsed),
              });
            }}
            onBlur={() => {
              setIsEditingPayment(false);
              setPaymentInput(formData.paymentCollected.toFixed(2));
            }}
            placeholder="0.00"
            className="flex-1 h-full pr-2 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => handleStepPayment(-500)}
            aria-label="Decrease Payment Collected"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0"
          >
            <Minus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
          <button
            type="button"
            onClick={() => handleStepPayment(500)}
            aria-label="Increase Payment Collected"
            className="w-[44px] h-full flex items-center justify-center text-[#5F6368] hover:bg-[#F5F6F7] active:bg-[#E8EAED] transition-colors shrink-0 mr-0.5"
          >
            <Plus className="w-[18px] h-[18px] stroke-[2.25]" />
          </button>
        </div>
      </div>

      {/* Call_Outcome Picker */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Call_Outcome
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
            {formData.callOutcome || ''}
          </span>
          <CaretDown />
        </button>
        {validationErrors.callOutcome && (
          <p className="mt-1 text-[12.5px] text-[#D93025]">
            Call_Outcome is required
          </p>
        )}
      </div>

      {/* Payment_Mode Picker */}
      <div>
        <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
          Payment_Mode
        </label>
        <button
          type="button"
          onClick={onOpenPaymentModePicker}
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] hover:border-[#80868B] rounded-[4px] flex items-center justify-between text-left focus:outline-none focus:border-[#2B73C7] transition-colors"
        >
          <span
            className={`text-[15.5px] truncate pr-2 ${
              formData.paymentMode ? 'text-[#202124]' : 'text-[#757575]'
            }`}
          >
            {formData.paymentMode || ''}
          </span>
          <CaretDown />
        </button>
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
            onClick={() => openPicker(followUpRef.current)}
            value={formatAppSheetDateTime(formData.followUpDate)}
            className="flex-1 h-full px-3.5 text-[15.5px] text-[#202124] tabular-nums bg-transparent focus:outline-none cursor-pointer"
          />
          <button
            type="button"
            onClick={() => openPicker(followUpRef.current)}
            aria-label="Select Follow Up Date"
            className="w-[46px] h-full flex items-center justify-center text-[#5F6368] hover:text-[#2B73C7] hover:bg-[#F5F6F7] transition-colors shrink-0"
          >
            <Calendar className="w-[19px] h-[19px]" />
          </button>
          <input
            ref={followUpRef}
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

      {/* Comments */}
      <div>
        <label
          htmlFor="field-call-notes"
          className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5"
        >
          Comments
        </label>
        <textarea
          id="field-call-notes"
          rows={2}
          value={formData.callNotes}
          onChange={(e) => onChange({ ...formData, callNotes: e.target.value })}
          className="w-full px-3.5 py-2.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors resize-none"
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
          onChange={(e) =>
            onChange({ ...formData, nextAction: e.target.value })
          }
          className="w-full h-[48px] px-3.5 bg-white border border-[#C4C7CC] rounded-[4px] text-[15.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7] transition-colors"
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

      <div>
        <label className="block text-[14.5px] text-[#3C4043] mb-1.5">Shop_Photo</label>
        <div className="flex gap-2">
          <button type="button" disabled={processingPhoto} onClick={() => cameraRef.current?.click()} className="flex-1 h-[48px] border border-[#C4C7CC] rounded-[4px] flex items-center justify-center gap-2 disabled:opacity-50">
            <Camera className="w-5 h-5" /> Camera
          </button>
          <button type="button" disabled={processingPhoto} onClick={() => galleryRef.current?.click()} className="flex-1 h-[48px] border border-[#C4C7CC] rounded-[4px] flex items-center justify-center gap-2 disabled:opacity-50">
            <ImageIcon className="w-5 h-5" /> Gallery
          </button>
        </div>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Take shop photo with camera" onChange={(e) => { void handlePhoto(e.target.files?.[0]); e.target.value = ''; }} />
        <input ref={galleryRef} type="file" accept="image/*" className="sr-only" aria-label="Choose shop photo from gallery" onChange={(e) => { void handlePhoto(e.target.files?.[0]); e.target.value = ''; }} />
        {formData.shopPhoto && (
          <div className="mt-2 relative w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={formData.shopPhoto} alt="Selected shop" className="h-32 max-w-full rounded object-cover" />
            <button type="button" aria-label="Remove shop photo" onClick={() => onChange({ ...formData, shopPhoto: '' })} className="absolute top-1 right-1 p-1 rounded bg-white text-[#D93025]"><Trash2 className="w-4 h-4" /></button>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="call-remarks" className="block text-[14.5px] text-[#3C4043] mb-1.5">Remarks</label>
        <textarea id="call-remarks" rows={2} value={formData.remarks || ''} onChange={(e) => onChange({ ...formData, remarks: e.target.value })} className="w-full px-3.5 py-2.5 border border-[#C4C7CC] rounded-[4px] resize-none" />
      </div>
      <div>
        <label htmlFor="call-dispatch" className="block text-[14.5px] text-[#3C4043] mb-1.5">Dispatch_Sent</label>
        <input id="call-dispatch" type="text" value={formData.dispatchSent || ''} onChange={(e) => onChange({ ...formData, dispatchSent: e.target.value })} className="w-full h-[48px] px-3.5 border border-[#C4C7CC] rounded-[4px]" />
      </div>
    </div>
  );
}

function CaretDown() {
  return (
    <svg
      width="10"
      height="6"
      viewBox="0 0 10 6"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M0 0.5L5 5.5L10 0.5H0Z" fill="#5F6368" />
    </svg>
  );
}
