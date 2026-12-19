'use client';

import React, { useMemo, useState } from 'react';
import {
  MapPin,
  MessageSquare,
  Mic,
  Phone,
  Trash2,
} from 'lucide-react';
import {
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
  PrimarySection,
} from '@/lib/types';
import { formatAppSheetDate, formatAppSheetDateTime } from '@/lib/seed-data';

interface AppListViewsProps {
  section: PrimarySection;
  searchQuery: string;
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  onSelectDealer: (dealer: DealerRecord) => void;
  onQuickLogCall: (dealer: DealerRecord) => void;
  onSelectCallLog: (call: CallLogRecord) => void;
  onSelectExpense: (expense: ExpenseRecord) => void;
  onDeleteCallLog: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onNotify: (msg: string) => void;
}

export default function AppListViews({
  section,
  searchQuery,
  dealers,
  callLogs,
  expenses,
  onSelectDealer,
  onQuickLogCall,
  onSelectCallLog,
  onSelectExpense,
  onDeleteCallLog,
  onDeleteExpense,
  onNotify,
}: AppListViewsProps) {
  const [assistantQuery, setAssistantQuery] = useState('');
  const [listening, setListening] = useState(false);

  const groupedDealers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? dealers.filter(
          (d) =>
            d.shopName.toLowerCase().includes(q) ||
            d.contactPerson.toLowerCase().includes(q) ||
            d.cityDistrict.toLowerCase().includes(q) ||
            d.gstin.toLowerCase().includes(q)
        )
      : dealers;

    const groups = new Map<string, DealerRecord[]>();
    for (const d of filtered) {
      const key = (d.cityDistrict || 'OTHER').toUpperCase();
      const arr = groups.get(key) || [];
      arr.push(d);
      groups.set(key, arr);
    }

    // Keep AGAR MALWA first to match screenshot
    const entries = Array.from(groups.entries());
    entries.sort(([a], [b]) => {
      if (a === 'AGAR MALWA') return -1;
      if (b === 'AGAR MALWA') return 1;
      return a.localeCompare(b);
    });
    return entries;
  }, [dealers, searchQuery]);

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return callLogs;
    return callLogs.filter(
      (c) =>
        c.shopName.toLowerCase().includes(q) ||
        c.salesmanName.toLowerCase().includes(q) ||
        c.callOutcome.toLowerCase().includes(q) ||
        c.cityDistrict.toLowerCase().includes(q)
    );
  }, [callLogs, searchQuery]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter(
      (e) =>
        e.salesmanName.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.remarks.toLowerCase().includes(q)
    );
  }, [expenses, searchQuery]);

  const assistantResults = useMemo(() => {
    const q = assistantQuery.trim().toLowerCase();
    if (!q) return null;
    return {
      dealers: dealers.filter(
        (d) =>
          d.shopName.toLowerCase().includes(q) ||
          d.contactPerson.toLowerCase().includes(q) ||
          d.cityDistrict.toLowerCase().includes(q)
      ),
      calls: callLogs.filter(
        (c) =>
          c.shopName.toLowerCase().includes(q) ||
          c.salesmanName.toLowerCase().includes(q) ||
          c.callOutcome.toLowerCase().includes(q)
      ),
    };
  }, [assistantQuery, dealers, callLogs]);

  const handleVoicePrompt = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      onNotify('Type a dealer name, city, or call outcome to search.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
      setListening(true);
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        setAssistantQuery(transcript);
      };
      rec.onerror = () => {
        setListening(false);
        onNotify('Voice capture unavailable — type to search.');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  if (section === 'assistant') {
    return (
      <div className="flex flex-col h-full bg-[#ECEFF1]">
        {/* Search Input Bar matching WA0022 */}
        <div className="bg-white border-y border-[#E5E7EB] px-4 h-[52px] flex items-center gap-3 shrink-0">
          <input
            type="text"
            value={assistantQuery}
            onChange={(e) => setAssistantQuery(e.target.value)}
            placeholder="what are you looking for?"
            aria-label="Assistant search"
            className="flex-1 h-full text-[15.5px] text-[#202124] placeholder:text-[#757575] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={handleVoicePrompt}
            aria-label="Voice search"
            className={`w-[40px] h-[40px] flex items-center justify-center rounded-full transition-colors ${
              listening
                ? 'text-[#2B73C7] bg-[#EBF3FC]'
                : 'text-[#202124] hover:bg-[#F1F3F4]'
            }`}
          >
            <Mic className="w-[20px] h-[20px]" />
          </button>
        </div>

        {/* Assistant Canvas */}
        <div className="flex-1 overflow-y-auto p-4 pb-24">
          {assistantResults && (
            <div className="space-y-4">
              {assistantResults.dealers.length === 0 &&
              assistantResults.calls.length === 0 ? (
                <div className="bg-white rounded-[4px] border border-[#E2E4E8] p-5 text-center text-[14px] text-[#5F6368]">
                  No records match &ldquo;{assistantQuery}&rdquo;.
                </div>
              ) : (
                <>
                  {assistantResults.dealers.length > 0 && (
                    <div className="bg-white rounded-[4px] border border-[#E2E4E8] divide-y divide-[#ECEEF1]">
                      <div className="px-4 py-2 text-[12.5px] font-medium text-[#5F6368]">
                        Dealers ({assistantResults.dealers.length})
                      </div>
                      {assistantResults.dealers.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onSelectDealer(d)}
                          className="w-full px-4 py-3 text-left hover:bg-[#F8F9FA] transition-colors"
                        >
                          <p className="text-[14.5px] font-bold text-[#202124]">
                            {d.shopName}
                          </p>
                          <p className="text-[13px] text-[#5F6368] mt-0.5">
                            {d.contactPerson} · {d.cityDistrict}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  {assistantResults.calls.length > 0 && (
                    <div className="bg-white rounded-[4px] border border-[#E2E4E8] divide-y divide-[#ECEEF1]">
                      <div className="px-4 py-2 text-[12.5px] font-medium text-[#5F6368]">
                        Daily Visits ({assistantResults.calls.length})
                      </div>
                      {assistantResults.calls.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onSelectCallLog(c)}
                          className="w-full px-4 py-3 text-left hover:bg-[#F8F9FA] transition-colors"
                        >
                          <p className="text-[14.5px] font-bold text-[#202124]">
                            {c.shopName}
                          </p>
                          <p className="text-[13px] text-[#5F6368] mt-0.5">
                            {c.callOutcome} · {c.salesmanName}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (section === 'visits') {
    return (
      <div className="flex-1 overflow-y-auto bg-white pb-24 divide-y divide-[#ECEEF1]">
        {filteredCalls.length === 0 ? (
          <div className="py-16 px-6 text-center text-[14.5px] text-[#5F6368]">
            No daily visits logged yet. Tap + to add a call log.
          </div>
        ) : (
          filteredCalls.map((call) => (
            <div
              key={call.id}
              onClick={() => onSelectCallLog(call)}
              className="px-4 py-3.5 hover:bg-[#F8F9FA] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold text-[#202124] leading-snug truncate">
                    {call.shopName}
                  </p>
                  <p className="text-[13.5px] text-[#3C4043] mt-0.5">
                    {call.salesmanName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12.5px] text-[#5F6368] tabular-nums">
                    <span className="text-[#2B73C7] font-medium">
                      {call.callOutcome}
                    </span>
                    {call.paymentMode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{call.paymentMode}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatAppSheetDate(call.visitDate)}</span>
                  </div>
                  {call.shopPhoto && (
                    <div className="mt-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={call.shopPhoto}
                        alt={`${call.shopName} photo`}
                        className="h-14 w-14 rounded-[4px] object-cover border border-[#DADCE0]"
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="text-[13.5px] font-medium text-[#202124] tabular-nums">
                    $ {call.orderValuePreGst.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteCallLog(call.id);
                    }}
                    aria-label="Delete call log"
                    className="p-1.5 text-[#5F6368] hover:text-[#D93025] rounded-[4px]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  if (section === 'expenses') {
    return (
      <div className="flex-1 overflow-y-auto bg-white pb-24 divide-y divide-[#ECEEF1]">
        {filteredExpenses.length === 0 ? (
          <div className="py-16 px-6 text-center text-[14.5px] text-[#5F6368]">
            No expenses logged yet. Tap + to add an expense.
          </div>
        ) : (
          filteredExpenses.map((exp) => (
            <div
              key={exp.id}
              onClick={() => onSelectExpense(exp)}
              className="px-4 py-3.5 hover:bg-[#F8F9FA] transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold text-[#202124] truncate">
                    {exp.salesmanName}
                  </p>
                  <p className="text-[13px] text-[#5F6368] mt-0.5">
                    {exp.category || 'Expense'} ·{' '}
                    {formatAppSheetDateTime(exp.expenseDate)}
                  </p>
                  {exp.remarks && (
                    <p className="text-[13px] text-[#3C4043] mt-1">
                      {exp.remarks}
                    </p>
                  )}
                  {exp.odoBillPhoto && (
                    <div className="mt-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={exp.odoBillPhoto}
                        alt="Odometer bill"
                        className="h-14 w-14 rounded-[4px] object-cover border border-[#DADCE0]"
                      />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[14.5px] font-semibold text-[#202124] tabular-nums">
                    ₹{exp.amount.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteExpense(exp.id);
                    }}
                    aria-label="Delete expense"
                    className="p-1.5 text-[#5F6368] hover:text-[#D93025] rounded-[4px]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  // Default: Dealer List matching WA0019
  return (
    <div className="flex-1 overflow-y-auto bg-white pb-24">
      {groupedDealers.length === 0 ? (
        <div className="py-16 px-6 text-center text-[14.5px] text-[#5F6368]">
          No dealers found.
        </div>
      ) : (
        groupedDealers.map(([city, items]) => (
          <div key={city}>
            {/* City Group Header (e.g. AGAR MALWA 12) */}
            <div className="px-4 py-2.5 flex items-center gap-2.5 bg-white sticky top-0 z-10 border-b border-[#F1F3F4]">
              <span className="text-[15.5px] font-normal text-[#202124] tracking-wide">
                {city}
              </span>
              <span className="bg-[#EBEDF0] text-[#5F6368] text-[12px] font-medium px-1.5 py-0.5 rounded-[4px] tabular-nums leading-none">
                {items.length}
              </span>
            </div>

            {/* Dealer Rows */}
            <div className="divide-y divide-[#ECEEF1]">
              {items.map((dealer) => (
                <div
                  key={dealer.id}
                  onClick={() => onSelectDealer(dealer)}
                  className="px-4 pt-3 pb-2.5 bg-white hover:bg-[#F8F9FA] active:bg-[#F1F3F4] transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[14.5px] font-bold text-[#202124] leading-snug">
                      {dealer.shopName}
                    </h3>
                    <span className="text-[14px] text-[#3C4043] tabular-nums shrink-0">
                      {dealer.openingOutstanding === 0
                        ? '0'
                        : dealer.openingOutstanding.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {dealer.contactPerson && (
                    <p className="mt-0.5 text-[14px] text-[#3C4043]">
                      {dealer.contactPerson}
                    </p>
                  )}

                  {/* Bottom-Right Action Icons (Phone, Message, MapPin) */}
                  <div className="mt-2 flex items-center justify-end gap-5">
                    {dealer.contactPhone && (
                      <>
                        <a
                          href={`tel:${dealer.contactPhone}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onNotify(
                              `Calling ${dealer.contactPerson || dealer.shopName} (${dealer.contactPhone})`
                            );
                          }}
                          aria-label={`Call ${dealer.shopName}`}
                          className="p-1 text-[#5F6368] hover:text-[#2B73C7] transition-colors"
                        >
                          <Phone className="w-[18px] h-[18px]" />
                        </a>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickLogCall(dealer);
                          }}
                          aria-label={`Log visit for ${dealer.shopName}`}
                          title="Log Daily Call"
                          className="p-1 text-[#5F6368] hover:text-[#2B73C7] transition-colors"
                        >
                          <MessageSquare className="w-[18px] h-[18px]" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNotify(
                          dealer.shopLatLong
                            ? `Location: ${dealer.shopLatLong}`
                            : 'No GPS coordinates saved for this dealer.'
                        );
                      }}
                      aria-label={`Location for ${dealer.shopName}`}
                      className="p-1 text-[#5F6368] hover:text-[#2B73C7] transition-colors"
                    >
                      <MapPin className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
