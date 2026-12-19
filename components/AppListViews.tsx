'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  MessageSquare,
  Mic,
  Phone,
  Store,
  Trash2,
} from 'lucide-react';
import {
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
  PrimarySection,
} from '@/lib/types';
import { formatAppSheetDate, formatAppSheetDateTime, formatINR } from '@/lib/seed-data';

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
  const [visibleCount, setVisibleCount] = useState(20);
  const listRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(20);
    listRef.current?.scrollTo({ top: 0 });
  }, [section, searchQuery]);

  useEffect(() => {
    const root = listRef.current;
    const target = loadMoreRef.current;
    if (!root || !target) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setVisibleCount((count) => count + 20);
    }, { root, rootMargin: '240px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [section, searchQuery, visibleCount]);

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
    for (const d of (searchQuery.trim() ? filtered : filtered.slice(0, visibleCount))) {
      const key = (d.cityDistrict || 'OTHER').toUpperCase();
      const arr = groups.get(key) || [];
      arr.push(d);
      groups.set(key, arr);
    }

    const entries = Array.from(groups.entries());
    entries.sort(([a], [b]) => {
      if (a === 'AGAR MALWA') return -1;
      if (b === 'AGAR MALWA') return 1;
      return a.localeCompare(b);
    });
    return entries;
  }, [dealers, searchQuery, visibleCount]);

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

  const visibleCalls = searchQuery.trim() ? filteredCalls : filteredCalls.slice(0, visibleCount);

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
        onresult: (e: {
          results: { [i: number]: { [j: number]: { transcript: string } } };
        }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: {
          results: { [i: number]: { [j: number]: { transcript: string } } };
        }) => void;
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
      <div className="flex flex-col h-full bg-[#F5F8FD]">
        <div className="bg-white border-b border-[#DCE6F5] px-4 h-[52px] flex items-center gap-3 shrink-0">
          <input
            type="text"
            value={assistantQuery}
            onChange={(e) => setAssistantQuery(e.target.value)}
            placeholder="Search dealers, visits, outcomes..."
            aria-label="Quick search"
            className="flex-1 h-full text-[14.5px] text-[#0A2E6E] placeholder:text-[#7A8FA8] bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={handleVoicePrompt}
            aria-label="Voice search"
            className={`w-[38px] h-[38px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
              listening
                ? 'text-[#0B6EF3] bg-[#EAF2FF]'
                : 'text-[#0A2E6E] hover:bg-[#EEF3FA]'
            }`}
          >
            <Mic className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto fs-scroll p-4 pb-28">
          {assistantResults && (
            <div className="space-y-3">
              {assistantResults.dealers.length === 0 &&
              assistantResults.calls.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DCE6F5] p-5 text-center text-[13.5px] text-[#52698E]">
                  No records match &ldquo;{assistantQuery}&rdquo;.
                </div>
              ) : (
                <>
                  {assistantResults.dealers.length > 0 && (
                    <div className="bg-white rounded-2xl border border-[#DCE6F5] divide-y divide-[#EEF3FA] overflow-hidden">
                      <div className="px-4 py-2 text-[12px] font-bold text-[#52698E] bg-[#F5F8FD]">
                        Dealers ({assistantResults.dealers.length})
                      </div>
                      {assistantResults.dealers.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onSelectDealer(d)}
                          className="w-full px-4 py-3 text-left hover:bg-[#F8FBFF] cursor-pointer"
                        >
                          <p className="text-[14px] font-bold text-[#0A2E6E]">
                            {d.shopName}
                          </p>
                          <p className="text-[12.5px] text-[#52698E]">
                            {d.contactPerson} · {d.cityDistrict}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  {assistantResults.calls.length > 0 && (
                    <div className="bg-white rounded-2xl border border-[#DCE6F5] divide-y divide-[#EEF3FA] overflow-hidden">
                      <div className="px-4 py-2 text-[12px] font-bold text-[#52698E] bg-[#F5F8FD]">
                        Daily Visits ({assistantResults.calls.length})
                      </div>
                      {assistantResults.calls.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onSelectCallLog(c)}
                          className="w-full px-4 py-3 text-left hover:bg-[#F8FBFF] cursor-pointer"
                        >
                          <p className="text-[14px] font-bold text-[#0A2E6E]">
                            {c.shopName}
                          </p>
                          <p className="text-[12.5px] text-[#52698E]">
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
      <div ref={listRef} className="flex-1 overflow-y-auto fs-scroll px-4 py-3 bg-white pb-28 space-y-2.5">
        {filteredCalls.length === 0 ? (
          <div className="py-16 px-6 text-center text-[14px] text-[#52698E]">
            No daily visits logged yet. Tap + to add a visit.
          </div>
        ) : (
          visibleCalls.map((call) => (
            <div
              key={call.id}
              onClick={() => onSelectCallLog(call)}
              className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 fs-card-shadow transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-[#0A2E6E] leading-snug truncate">
                    {call.shopName}
                  </p>
                  <p className="text-[12.5px] text-[#476088] mt-0.5 truncate">
                    {call.salesmanName}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[12px] text-[#52698E] tabular-nums">
                    <span className="text-[#0B6EF3] font-bold">
                      {call.callOutcome || 'Logged'}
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
                        className="h-14 w-14 rounded-xl object-cover border border-[#DCE6F5]"
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="text-[13.5px] font-extrabold text-[#0A2E6E] tabular-nums">
                    {formatINR(call.orderValuePreGst)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteCallLog(call.id);
                    }}
                    aria-label="Delete call log"
                    className="p-1.5 text-[#DC2626] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
        {!searchQuery.trim() && visibleCalls.length < filteredCalls.length && <div ref={loadMoreRef} className="h-8" aria-label="Loading more visits" />}
      </div>
    );
  }

  if (section === 'expenses') {
    return (
      <div className="flex-1 overflow-y-auto fs-scroll px-4 py-3 bg-white pb-28 space-y-2.5">
        {filteredExpenses.length === 0 ? (
          <div className="py-16 px-6 text-center text-[14px] text-[#52698E]">
            No expenses logged yet. Tap + to add an expense.
          </div>
        ) : (
          filteredExpenses.map((exp) => (
            <div
              key={exp.id}
              onClick={() => onSelectExpense(exp)}
              className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 fs-card-shadow transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-[#0A2E6E] truncate">
                    {exp.salesmanName}
                  </p>
                  <p className="text-[12.5px] text-[#52698E] mt-0.5">
                    {exp.category || 'Expense'} ·{' '}
                    {formatAppSheetDateTime(exp.expenseDate)}
                  </p>
                  {exp.remarks && (
                    <p className="text-[12.5px] text-[#3B5680] mt-1">
                      {exp.remarks}
                    </p>
                  )}
                  {exp.odoBillPhoto && (
                    <div className="mt-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={exp.odoBillPhoto}
                        alt="Odometer bill"
                        className="h-14 w-14 rounded-xl object-cover border border-[#DCE6F5]"
                      />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[14.5px] font-extrabold text-[#0A2E6E] tabular-nums">
                    {formatINR(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteExpense(exp.id);
                    }}
                    aria-label="Delete expense"
                    className="p-1.5 text-[#DC2626] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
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

  // Dealer List styled in Field Sales Navy + Electric Blue theme
  return (
    <div ref={listRef} className="flex-1 overflow-y-auto fs-scroll bg-white pb-28">
      {groupedDealers.length === 0 ? (
        <div className="py-16 px-6 text-center text-[14px] text-[#52698E]">
          No dealers found.
        </div>
      ) : (
        <>{groupedDealers.map(([city, items]) => (
          <div key={city}>
            <div className="px-4 py-2 flex items-center gap-2 bg-[#F5F8FD] sticky top-0 z-10 border-y border-[#E6ECF5]">
              <span className="text-[12.5px] font-bold text-[#0A2E6E] tracking-wide">
                {city}
              </span>
              <span className="text-[11.5px] font-bold text-[#0B6EF3] tabular-nums">
                ({items.length})
              </span>
            </div>

            <div className="px-4 py-2.5 space-y-2.5">
              {items.map((dealer) => (
                <div
                  key={dealer.id}
                  onClick={() => onSelectDealer(dealer)}
                  className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 fs-card-shadow transition-all cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0 mt-0.5">
                      <Store className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[13.5px] font-bold text-[#0A2E6E] leading-snug">
                          {dealer.shopName}
                        </h3>
                        <span className="text-[13px] font-bold text-[#0A2E6E] tabular-nums shrink-0">
                          {dealer.openingOutstanding === 0
                            ? '₹0'
                            : formatINR(dealer.openingOutstanding)}
                        </span>
                      </div>

                      {dealer.contactPerson && (
                        <p className="mt-0.5 text-[12.5px] text-[#52698E] truncate">
                          {dealer.contactPerson}
                          {dealer.dealerTier ? ` · ${dealer.dealerTier}` : ''}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-end gap-2">
                        {dealer.contactPhone && (
                          <a
                            href={`tel:${dealer.contactPhone}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onNotify(
                                `Calling ${dealer.contactPerson || dealer.shopName}`
                              );
                            }}
                            aria-label={`Call ${dealer.shopName}`}
                            className="h-8 px-2.5 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] flex items-center gap-1 text-[11.5px] font-semibold transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickLogCall(dealer);
                          }}
                          className="h-8 px-2.5 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0B6EF3] flex items-center gap-1 text-[11.5px] font-bold cursor-pointer transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Log Visit</span>
                        </button>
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
                          className="h-8 w-8 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}{!searchQuery.trim() && dealers.length > visibleCount && <div ref={loadMoreRef} className="h-8" aria-label="Loading more dealers" />}</>)}
    </div>
  );
}
