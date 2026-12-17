'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  PhoneCall,
  Plus,
  Search,
  Trash2,
  Edit3,
  MapPin,
} from 'lucide-react';
import { CallLogRecord, DealerRecord } from '@/lib/types';
import { formatAppSheetDateTime } from '@/lib/seed-data';

interface RecordsDirectoryProps {
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  activeDirectoryTab: 'dealers' | 'calls';
  onDirectoryTabChange: (tab: 'dealers' | 'calls') => void;
  onEditDealer: (dealer: DealerRecord) => void;
  onLogCallForDealer: (dealer: DealerRecord) => void;
  onDeleteDealer: (id: string) => void;
  onDeleteCallLog: (id: string) => void;
  onNewDealer: () => void;
  onNewCallLog: () => void;
  editingDealerId: string | null;
}

export default function RecordsDirectory({
  dealers,
  callLogs,
  activeDirectoryTab,
  onDirectoryTabChange,
  onEditDealer,
  onLogCallForDealer,
  onDeleteDealer,
  onDeleteCallLog,
  onNewDealer,
  onNewCallLog,
  editingDealerId,
}: RecordsDirectoryProps) {
  const [search, setSearch] = useState('');

  const totalOutstanding = useMemo(
    () => dealers.reduce((sum, d) => sum + (d.openingOutstanding || 0), 0),
    [dealers]
  );

  const totalCollected = useMemo(
    () => callLogs.reduce((sum, c) => sum + (c.paymentCollected || 0), 0),
    [callLogs]
  );

  const filteredDealers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return dealers;
    return dealers.filter(
      (d) =>
        d.shopName.toLowerCase().includes(q) ||
        d.salesmanName.toLowerCase().includes(q) ||
        d.gstin.toLowerCase().includes(q) ||
        d.city.toLowerCase().includes(q) ||
        d.dealerTier.toLowerCase().includes(q)
    );
  }, [dealers, search]);

  const filteredCalls = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return callLogs;
    return callLogs.filter(
      (c) =>
        c.shopName.toLowerCase().includes(q) ||
        c.salesmanName.toLowerCase().includes(q) ||
        c.callOutcome.toLowerCase().includes(q) ||
        c.callNotes.toLowerCase().includes(q)
    );
  }, [callLogs, search]);

  const handleExportCsv = () => {
    if (activeDirectoryTab === 'dealers') {
      const headers = [
        'Shop_Name',
        'Salesman_Name',
        'GSTIN',
        'Buyer_Category',
        'Dealer_Tier',
        'Opening_Outstanding',
        'Shop_LatLong',
        'Last_Visit_Date',
        'Shop_Phone',
        'City',
      ];
      const rows = filteredDealers.map((d) => [
        d.shopName,
        d.salesmanName,
        d.gstin,
        d.buyerCategory,
        d.dealerTier,
        d.openingOutstanding.toFixed(2),
        d.shopLatLong,
        formatAppSheetDateTime(d.lastVisitDate),
        d.contactPhone,
        d.city,
      ]);
      downloadCsv('dealer_master_export.csv', [headers, ...rows]);
    } else {
      const headers = [
        'Shop_Name',
        'Salesman_Name',
        'Call_Outcome',
        'Payment_Collected',
        'Follow_Up_Date',
        'Call_Notes',
        'Next_Action',
        'Geo_Location',
      ];
      const rows = filteredCalls.map((c) => [
        c.shopName,
        c.salesmanName,
        c.callOutcome,
        c.paymentCollected.toFixed(2),
        formatAppSheetDateTime(c.followUpDate),
        c.callNotes,
        c.nextAction,
        c.gpsLocation,
      ]);
      downloadCsv('call_logs_export.csv', [headers, ...rows]);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Directory Header */}
      <div className="px-5 pt-4 pb-3 border-b border-[#E5E7EB] shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold text-[#202124] leading-tight">
              Dealer &amp; Call Records
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#5F6368] tabular-nums">
              <span>{dealers.length} Dealers</span>
              <span aria-hidden="true">·</span>
              <span>
                ₹
                {totalOutstanding.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                Outstanding
              </span>
              <span aria-hidden="true">·</span>
              <span>{callLogs.length} Calls Logged</span>
              <span aria-hidden="true">·</span>
              <span>
                ₹
                {totalCollected.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                Collected
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-[40px] px-3 border border-[#C4C7CC] rounded-[4px] text-[13px] font-medium text-[#3C4043] hover:bg-[#F8F9FA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-4 h-4 text-[#5F6368]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={
                activeDirectoryTab === 'dealers' ? onNewDealer : onNewCallLog
              }
              className="h-[40px] px-3.5 bg-[#2B73C7] hover:bg-[#2362AC] text-white rounded-[4px] text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>
                {activeDirectoryTab === 'dealers' ? 'New Dealer' : 'Log Call'}
              </span>
            </button>
          </div>
        </div>

        {/* Sub-tabs & Search */}
        <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F1F3F4] rounded-[4px] self-start">
            <button
              type="button"
              onClick={() => onDirectoryTabChange('dealers')}
              className={`px-3.5 py-1.5 text-[13px] font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors ${
                activeDirectoryTab === 'dealers'
                  ? 'bg-white text-[#202124] shadow-xs'
                  : 'text-[#5F6368] hover:text-[#202124]'
              }`}
            >
              Dealers ({dealers.length})
            </button>
            <button
              type="button"
              onClick={() => onDirectoryTabChange('calls')}
              className={`px-3.5 py-1.5 text-[13px] font-medium rounded-[3px] whitespace-nowrap shrink-0 transition-colors ${
                activeDirectoryTab === 'calls'
                  ? 'bg-white text-[#202124] shadow-xs'
                  : 'text-[#5F6368] hover:text-[#202124]'
              }`}
            >
              Call Logs ({callLogs.length})
            </button>
          </div>

          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-[#5F6368] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeDirectoryTab === 'dealers'
                  ? 'Search shop, GSTIN, city...'
                  : 'Search shop, salesman, outcome...'
              }
              className="w-full h-[38px] pl-9 pr-3 bg-white border border-[#C4C7CC] rounded-[4px] text-[13.5px] text-[#202124] placeholder:text-[#757575] focus:outline-none focus:border-[#2B73C7]"
            />
          </div>
        </div>
      </div>

      {/* Records List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#ECEEF1]">
        {activeDirectoryTab === 'dealers' ? (
          filteredDealers.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <p className="text-[15px] font-medium text-[#202124]">
                No matching dealers found
              </p>
              <p className="mt-1 text-[13.5px] text-[#5F6368]">
                Adjust your search or create a new dealer entry.
              </p>
            </div>
          ) : (
            filteredDealers.map((dealer) => {
              const isEditing = editingDealerId === dealer.id;
              return (
                <div
                  key={dealer.id}
                  className={`px-5 py-3.5 transition-colors ${
                    isEditing ? 'bg-[#EBF3FC]/60' : 'hover:bg-[#F8F9FA]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      onClick={() => onEditDealer(dealer)}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <h3 className="text-[15px] font-semibold text-[#202124] leading-snug truncate">
                        {dealer.shopName}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#5F6368]">
                        <span>{dealer.salesmanName || 'Unassigned'}</span>
                        {dealer.dealerTier && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#2B73C7] font-medium">
                              {dealer.dealerTier}
                            </span>
                          </>
                        )}
                        {dealer.buyerCategory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{dealer.buyerCategory}</span>
                          </>
                        )}
                        {dealer.city && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{dealer.city}</span>
                          </>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#3C4043] tabular-nums">
                        <span>
                          Outstanding: ₹
                          {dealer.openingOutstanding.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        {dealer.gstin && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[12px]">
                              GSTIN: {dealer.gstin}
                            </span>
                          </>
                        )}
                        {dealer.shopLatLong && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#5F6368]">
                              <MapPin className="w-3 h-3" />
                              {dealer.shopLatLong}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLogCallForDealer(dealer)}
                        title="Log call for this shop"
                        className="min-h-[38px] px-2.5 text-[12.5px] font-medium text-[#2B73C7] hover:bg-[#EBF3FC] rounded-[4px] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Log Call</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditDealer(dealer)}
                        aria-label={`Edit ${dealer.shopName}`}
                        title="Edit Dealer"
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center text-[#5F6368] hover:text-[#202124] hover:bg-[#ECEEF1] rounded-[4px] transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDealer(dealer.id)}
                        aria-label={`Delete ${dealer.shopName}`}
                        title="Delete Dealer"
                        className="min-w-[38px] min-h-[38px] flex items-center justify-center text-[#5F6368] hover:text-[#D93025] hover:bg-[#FCE8E6] rounded-[4px] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )
        ) : filteredCalls.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-[15px] font-medium text-[#202124]">
              No call logs recorded yet
            </p>
            <p className="mt-1 text-[13.5px] text-[#5F6368]">
              Use the Call Log tab to log a dealer visit or call outcome.
            </p>
          </div>
        ) : (
          filteredCalls.map((call) => (
            <div
              key={call.id}
              className="px-5 py-3.5 hover:bg-[#F8F9FA] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-semibold text-[#202124] leading-snug truncate">
                    {call.shopName}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#5F6368]">
                    <span>{call.salesmanName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#2B73C7]">
                      {call.callOutcome}
                    </span>
                    {call.paymentCollected > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#188038] font-medium tabular-nums">
                          Collected ₹
                          {call.paymentCollected.toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </>
                    )}
                  </div>
                  {call.callNotes && (
                    <p className="mt-1.5 text-[13px] text-[#3C4043] leading-relaxed">
                      {call.callNotes}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-[#5F6368] tabular-nums">
                    <span>
                      Follow-Up: {formatAppSheetDateTime(call.followUpDate)}
                    </span>
                    {call.nextAction && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Next: {call.nextAction}</span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteCallLog(call.id)}
                  aria-label={`Delete call log for ${call.shopName}`}
                  title="Delete Call Log"
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center text-[#5F6368] hover:text-[#D93025] hover:bg-[#FCE8E6] rounded-[4px] transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function downloadCsv(filename: string, rows: string[][]) {
  const escaped = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');
  const blob = new Blob([escaped], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
