'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Mic,
  Phone,
  Plus,
  Store,
  Trash2,
} from 'lucide-react';
import {
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
  PrimarySection,
} from '@/lib/types';
import {
  formatAppSheetDate,
  formatAppSheetDateTime,
  formatINR,
  formatReadableDate,
} from '@/lib/seed-data';

import { isPendingFollowUp } from '@/lib/follow-ups';
import { normalizeIndianPhoneNumbers, recordDialAttempt, getDealerCallStats } from '@/lib/call-attempts';

const PAGE_SIZE = 20;

interface AppListViewsProps {
  section: PrimarySection;
  searchQuery: string;
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  visitFilter?: 'pending' | 'completed' | 'all';
  onVisitFilterChange?: (filter: 'pending' | 'completed' | 'all') => void;
  onSelectDealer: (dealer: DealerRecord) => void;
  onAddNewDealer?: () => void;
  onQuickLogCall: (dealer: DealerRecord, status?: 'planned' | 'completed') => void;
  onAddNewVisit?: (status?: 'planned' | 'completed') => void;
  onMarkVisitCompleted?: (call: CallLogRecord) => void;
  onSelectCallLog: (call: CallLogRecord) => void;
  onSelectFollowUp?: (call: CallLogRecord) => void;
  onSelectExpense: (expense: ExpenseRecord) => void;
  onDeleteCallLog?: (id: string) => void;
  onDeleteExpense?: (id: string) => void;
  onNotify: (msg: string) => void;
}

export default function AppListViews({
  section,
  searchQuery,
  dealers,
  callLogs,
  expenses,
  visitFilter = 'pending',
  onVisitFilterChange,
  onSelectDealer,
  onAddNewDealer,
  onQuickLogCall,
  onAddNewVisit,
  onMarkVisitCompleted,
  onSelectCallLog,
  onSelectFollowUp,
  onSelectExpense,
  onDeleteCallLog,
  onDeleteExpense,
  onNotify,
}: AppListViewsProps) {
  const [assistantQuery, setAssistantQuery] = useState('');
  const [listening, setListening] = useState(false);
  const [localVisitTab, setLocalVisitTab] = useState<'pending' | 'completed' | 'all'>(
    visitFilter
  );
  const activeVisitTab = onVisitFilterChange ? visitFilter : localVisitTab;
  const setActiveVisitTab = (tab: 'pending' | 'completed' | 'all') => {
    setLocalVisitTab(tab);
    onVisitFilterChange?.(tab);
  };

  const filterKey = `${section}|${searchQuery}|${activeVisitTab}`;
  const [pagination, setPagination] = useState({ key: filterKey, count: PAGE_SIZE });
  const visibleCount = pagination.key === filterKey ? pagination.count : PAGE_SIZE;

  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const loadingMore = loadingKey === filterKey;

  const listRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const loadingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (loadingTimerRef.current) {
      clearTimeout(loadingTimerRef.current);
      loadingTimerRef.current = null;
    }
    listRef.current?.scrollTo({ top: 0 });
  }, [filterKey]);

  useEffect(() => {
    return () => {
      if (loadingTimerRef.current) clearTimeout(loadingTimerRef.current);
    };
  }, []);

  // Filtered dealers for Shop tab
  const filteredDealers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dealers;
    return dealers.filter(
      (d) =>
        d.shopName.toLowerCase().includes(q) ||
        d.contactPerson.toLowerCase().includes(q) ||
        d.cityDistrict.toLowerCase().includes(q) ||
        d.gstin.toLowerCase().includes(q) ||
        d.salesmanName.toLowerCase().includes(q)
    );
  }, [dealers, searchQuery]);

  const displayedDealers = useMemo(
    () => filteredDealers.slice(0, visibleCount),
    [filteredDealers, visibleCount]
  );

  // Lookup sets for visited / planned status
  const completedShopNames = useMemo(() => {
    const set = new Set<string>();
    for (const c of callLogs) {
      if (c.visitStatus !== 'planned' && c.shopName) {
        set.add(c.shopName.trim().toLowerCase());
      }
    }
    return set;
  }, [callLogs]);

  const plannedShopNames = useMemo(() => {
    const set = new Set<string>();
    for (const c of callLogs) {
      if (c.visitStatus === 'planned' && c.shopName) {
        set.add(c.shopName.trim().toLowerCase());
      }
    }
    return set;
  }, [callLogs]);

  const groupedDealers = useMemo(() => {
    const groups = new Map<string, DealerRecord[]>();
    for (const d of displayedDealers) {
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
  }, [displayedDealers]);

  // Visit filtering
  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return callLogs;
    return callLogs.filter(
      (c) =>
        c.shopName.toLowerCase().includes(q) ||
        c.salesmanName.toLowerCase().includes(q) ||
        c.callOutcome.toLowerCase().includes(q) ||
        c.cityDistrict.toLowerCase().includes(q) ||
        c.tourRouteName.toLowerCase().includes(q)
    );
  }, [callLogs, searchQuery]);

  const plannedCalls = useMemo(
    () => filteredCalls.filter((c) => c.visitStatus === 'planned'),
    [filteredCalls]
  );

  const completedCalls = useMemo(
    () => filteredCalls.filter((c) => c.visitStatus !== 'planned'),
    [filteredCalls]
  );

  const followUpDueCalls = useMemo(
    () =>
      completedCalls.filter(isPendingFollowUp),
    [completedCalls]
  );

  const unvisitedDealers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dealers.filter((d) => {
      const key = d.shopName.trim().toLowerCase();
      if (completedShopNames.has(key) || plannedShopNames.has(key)) return false;
      if (!q) return true;
      return (
        d.shopName.toLowerCase().includes(q) ||
        d.contactPerson.toLowerCase().includes(q) ||
        d.cityDistrict.toLowerCase().includes(q)
      );
    });
  }, [dealers, completedShopNames, plannedShopNames, searchQuery]);

  const totalToVisitCount = plannedCalls.length + unvisitedDealers.length;

  const hasMoreForCurrentView = useMemo(() => {
    if (section === 'dealers') return visibleCount < filteredDealers.length;
    if (section === 'visits') {
      if (activeVisitTab === 'pending') return visibleCount < unvisitedDealers.length;
      if (activeVisitTab === 'completed') return visibleCount < completedCalls.length;
      return visibleCount < filteredCalls.length;
    }
    return false;
  }, [
    section,
    visibleCount,
    filteredDealers.length,
    activeVisitTab,
    unvisitedDealers.length,
    completedCalls.length,
    filteredCalls.length,
  ]);

  const triggerLoadMore = useCallback(() => {
    if (loadingMore || !hasMoreForCurrentView) return;
    const keyAtStart = filterKey;
    setLoadingKey(keyAtStart);
    loadingTimerRef.current = setTimeout(() => {
      setPagination((prev) => ({
        key: keyAtStart,
        count: (prev.key === keyAtStart ? prev.count : PAGE_SIZE) + PAGE_SIZE,
      }));
      setLoadingKey((cur) => (cur === keyAtStart ? null : cur));
    }, 220);
  }, [loadingMore, hasMoreForCurrentView, filterKey]);

  // IntersectionObserver for smooth scroll-to-fetch
  useEffect(() => {
    const root = listRef.current;
    const target = loadMoreRef.current;
    if (!root || !target || !hasMoreForCurrentView) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) triggerLoadMore();
      },
      { root, rootMargin: '200px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [triggerLoadMore, hasMoreForCurrentView, visibleCount, section, activeVisitTab]);

  // Scroll event fallback so rapid scrolling always fetches the next 20
  const handleContainerScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!hasMoreForCurrentView || loadingMore) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 180) {
      triggerLoadMore();
    }
  };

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
                        Shops / Dealers ({assistantResults.dealers.length})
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
                        Visits ({assistantResults.calls.length})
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
                            {c.visitStatus === 'planned'
                              ? 'To Visit'
                              : c.callOutcome || 'Visited'}{' '}
                            · {c.salesmanName}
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

  /* ------------------------------------------------------------------------ */
  /*  VISITS TAB — To Visit (Pending), Visited (Done), All + New Visit Add    */
  /* ------------------------------------------------------------------------ */
  if (section === 'visits') {
    const visibleUnvisited = unvisitedDealers.slice(0, visibleCount);
    const visibleCompleted = completedCalls.slice(0, visibleCount);
    const visibleAll = filteredCalls.slice(0, visibleCount);

    const renderCompletedCard = (call: CallLogRecord) => {
      const isConverted =
        call.converted === 'Yes' ||
        (!call.converted &&
          (call.callOutcome === 'Order Booked' || call.orderValuePreGst > 0));
      const isVerified = Boolean(call.gpsLocation && call.shopPhoto);
      return (
        <div
          key={call.id}
          onClick={() => onSelectCallLog(call)}
          className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 fs-card-shadow transition-colors cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className="text-[14px] font-bold text-[#0A2E6E] leading-snug truncate">
                  {call.shopName}
                </p>
                {call.callId && (
                  <span className="px-1.5 py-0.5 rounded bg-[#F0F5FC] text-[#476088] text-[10px] font-bold tabular-nums shrink-0">
                    #{call.callId}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] text-[10.5px] font-bold shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Visited
                </span>
                {isVerified && (
                  <span className="px-1.5 py-0.5 rounded bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-bold shrink-0">
                    Verified
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[#476088] mt-0.5 truncate">
                {call.cityDistrict}
                {call.stateCode ? `, ${call.stateCode}` : ''}
                {call.salesmanName ? ` · ${call.salesmanName}` : ''}
              </p>
              {(call.routeFrom || call.routeTo || call.distanceKm != null) && (
                <p className="text-[11.5px] text-[#52698E] mt-1 truncate tabular-nums">
                  {call.routeFrom || call.routeTo
                    ? `${call.routeFrom || 'Start'} → ${call.routeTo || 'Shop'}`
                    : call.tourRouteName}
                  {call.distanceKm != null ? ` · ${call.distanceKm} KM` : ''}
                </p>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#52698E] tabular-nums">
                <span className="text-[#0B6EF3] font-bold">
                  {call.callOutcome || 'Completed'}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-bold ${
                    isConverted ? 'text-[#15803D]' : 'text-[#64748B]'
                  }`}
                >
                  Converted: {isConverted ? 'Yes' : 'No'}
                </span>
                {call.liveDemoShown && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Demo: {call.liveDemoShown}</span>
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
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="text-[13.5px] font-extrabold text-[#0A2E6E] tabular-nums">
                {formatINR(call.orderValuePreGst)}
              </span>
              {call.paymentCollected > 0 && (
                <span className="text-[11px] font-bold text-[#15803D] tabular-nums">
                  Coll: {formatINR(call.paymentCollected)}
                </span>
              )}
              {onDeleteCallLog && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteCallLog(call.id);
                  }}
                  aria-label="Delete visit"
                  className="p-1.5 text-[#DC2626] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      );
    };

    const renderPlannedCard = (call: CallLogRecord) => (
      <div
        key={call.id}
        onClick={() => onSelectCallLog(call)}
        className="p-3.5 rounded-2xl bg-[#F8FBFF] border border-[#BFD8FF] hover:border-[#0B6EF3] fs-card-shadow transition-colors cursor-pointer"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-[14px] font-bold text-[#0A2E6E] leading-snug truncate">
                {call.shopName}
              </p>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#DBEAFE] text-[#1D4ED8] text-[10.5px] font-bold shrink-0">
                <Clock className="w-3 h-3" />
                To Visit
              </span>
            </div>
            <p className="text-[12px] text-[#476088] mt-0.5 truncate">
              {call.salesmanName || 'Unassigned'}
              {call.cityDistrict ? ` · ${call.cityDistrict}` : ''}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-[#52698E] tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0A2E6E]">
                <Calendar className="w-3 h-3 text-[#0B6EF3]" />
                {formatReadableDate(call.visitDate || call.followUpDate)}
              </span>
              {call.tourRouteName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{call.tourRouteName}</span>
                </>
              )}
            </div>
            {(call.nextAction || call.callNotes) && (
              <p className="mt-1 text-[11.5px] text-[#3B5680] line-clamp-1">
                {call.nextAction || call.callNotes}
              </p>
            )}
          </div>
          {onDeleteCallLog && (<button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteCallLog(call.id);
            }}
            aria-label="Delete planned visit"
            className="p-1.5 text-[#DC2626] hover:bg-[#FEE2E2] rounded-lg cursor-pointer shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>)}
        </div>
        <div className="mt-2.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onMarkVisitCompleted) {
                onMarkVisitCompleted(call);
              } else {
                onSelectCallLog(call);
              }
            }}
            className="h-8 px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-[11.5px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Mark Visited</span>
          </button>
        </div>
      </div>
    );

    return (
      <div className="flex-1 flex flex-col min-h-0 bg-white">
        {/* Sticky Visits Action & Segmented Filter Header */}
        <div className="px-4 pt-3 pb-2.5 bg-white border-b border-[#E6ECF5] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[#52698E]">
                {activeVisitTab === 'pending'
                  ? `Kaha visit karna hai · ${totalToVisitCount} pending`
                  : activeVisitTab === 'completed'
                  ? `Kaha kar liya · ${completedCalls.length} done`
                  : `All visits · ${filteredCalls.length} records`}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onAddNewVisit?.(activeVisitTab === 'completed' ? 'completed' : 'planned')
              }
              className="h-9 px-3 rounded-xl bg-[#0B6EF3] hover:bg-[#085AD1] active:scale-[0.98] text-white text-[12.5px] font-bold flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0 transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Visit</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF3FA]">
            {(
              [
                { id: 'pending', label: `To Visit (${totalToVisitCount})` },
                { id: 'completed', label: `Visited (${completedCalls.length})` },
                { id: 'all', label: `All (${filteredCalls.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveVisitTab(tab.id)}
                className={`h-8 rounded-lg text-[11.5px] font-bold transition-all cursor-pointer truncate px-1 ${
                  activeVisitTab === tab.id
                    ? 'bg-white text-[#0A2E6E] shadow-xs'
                    : 'text-[#52698E] hover:text-[#0A2E6E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Visit Content */}
        <div
          ref={listRef}
          onScroll={handleContainerScroll}
          className="flex-1 overflow-y-auto fs-scroll px-4 py-3 pb-28 space-y-3"
        >
          {activeVisitTab === 'pending' && (
            <>
              {/* Planned Visits added by user */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-bold text-[#0A2E6E] uppercase tracking-wide">
                    Planned Visits ({plannedCalls.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => onAddNewVisit?.('planned')}
                    className="text-[11.5px] font-bold text-[#0B6EF3] hover:underline cursor-pointer"
                  >
                    + Plan Visit
                  </button>
                </div>
                {plannedCalls.length === 0 ? (
                  <div className="p-4 rounded-2xl border border-dashed border-[#CBD8EC] text-center text-[12.5px] text-[#52698E]">
                    No planned visits yet. Tap &ldquo;+ Add Visit&rdquo; to schedule one.
                  </div>
                ) : (
                  plannedCalls.map(renderPlannedCard)
                )}
              </div>

              {/* Follow-up Due from Completed Visits */}
              {followUpDueCalls.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-[12px] font-bold text-[#0A2E6E] uppercase tracking-wide">
                    Pending Follow-ups ({followUpDueCalls.length})
                  </p>
                  {followUpDueCalls.map((call) => (
                    <div
                      key={`fu-${call.id}`}
                      onClick={() => (onSelectFollowUp || onSelectCallLog)(call)}
                      className="p-3 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] hover:border-[#F59E0B] cursor-pointer transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-[13.5px] font-bold text-[#0A2E6E] truncate">
                            {call.shopName}
                          </p>
                          <p className="text-[11.5px] text-[#92400E] font-semibold mt-0.5">
                            {call.callOutcome} · Next:{' '}
                            {formatReadableDate(call.followUpDate)}
                          </p>
                          {call.nextAction && (
                            <p className="text-[11.5px] text-[#52698E] mt-0.5 truncate">
                              {call.nextAction}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const matched = dealers.find(
                              (d) =>
                                d.shopName.trim().toLowerCase() ===
                                call.shopName.trim().toLowerCase()
                            );
                            if (matched) {
                              onQuickLogCall(matched, 'completed');
                            } else {
                              onSelectCallLog(call);
                            }
                          }}
                          className="h-8 px-2.5 rounded-lg bg-[#0B6EF3] text-white text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          Visit Again
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pending Dealers (Not Visited Yet) — 20 per scroll */}
              <div className="space-y-2 pt-1">
                <p className="text-[12px] font-bold text-[#0A2E6E] uppercase tracking-wide">
                  Pending Shops ({visibleUnvisited.length} of {unvisitedDealers.length})
                </p>
                {unvisitedDealers.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] text-center text-[13px] font-semibold text-[#15803D]">
                    All shops have been visited!
                  </div>
                ) : (
                  visibleUnvisited.map((dealer) => (
                    <div
                      key={dealer.id}
                      className="p-3 rounded-2xl bg-white border border-[#DCE6F5] fs-card-shadow flex items-center gap-3"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-bold text-[#0A2E6E] truncate">
                          {dealer.shopName}
                        </p>
                        <p className="text-[11.5px] text-[#52698E] truncate">
                          {dealer.cityDistrict}
                          {dealer.contactPerson ? ` · ${dealer.contactPerson}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onQuickLogCall(dealer, 'planned')}
                          className="h-8 px-2 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] text-[11px] font-bold cursor-pointer"
                        >
                          Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuickLogCall(dealer, 'completed')}
                          className="h-8 px-2.5 rounded-lg bg-[#0B6EF3] hover:bg-[#085AD1] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Visit</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {activeVisitTab === 'completed' && (
            <>
              {completedCalls.length === 0 ? (
                <div className="py-14 px-6 text-center text-[14px] text-[#52698E] space-y-3">
                  <p>No completed visits yet.</p>
                  <button
                    type="button"
                    onClick={() => onAddNewVisit?.('completed')}
                    className="h-10 px-4 rounded-xl bg-[#0B6EF3] text-white text-[13px] font-bold cursor-pointer"
                  >
                    + Add Completed Visit
                  </button>
                </div>
              ) : (
                visibleCompleted.map(renderCompletedCard)
              )}
            </>
          )}

          {activeVisitTab === 'all' && (
            <>
              {filteredCalls.length === 0 ? (
                <div className="py-14 px-6 text-center text-[14px] text-[#52698E]">
                  No visits logged yet. Tap &ldquo;+ Add Visit&rdquo; to begin.
                </div>
              ) : (
                visibleAll.map((call) =>
                  call.visitStatus === 'planned'
                    ? renderPlannedCard(call)
                    : renderCompletedCard(call)
                )
              )}
            </>
          )}

          {/* Pagination Sentinel / Loading Indicator */}
          {hasMoreForCurrentView && (
            <div ref={loadMoreRef} className="pt-2 pb-4 flex flex-col items-center gap-2">
              {loadingMore ? (
                <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#0B6EF3]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading next {PAGE_SIZE}...</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={triggerLoadMore}
                  className="h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0B6EF3] text-[12.5px] font-bold cursor-pointer transition-colors"
                >
                  Load more ({PAGE_SIZE})
                </button>
              )}
            </div>
          )}
        </div>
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
                  {onDeleteExpense && (<button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteExpense(exp.id);
                    }}
                    aria-label="Delete expense"
                    className="p-1.5 text-[#DC2626] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  SHOP (DEALER LIST) — 20 Initial Fetch + Scroll-to-Fetch Next 20         */
  /* ------------------------------------------------------------------------ */
  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white">
      {/* Sticky Shop Count & Quick Add Bar */}
      <div className="px-4 py-2.5 bg-white border-b border-[#E6ECF5] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <p className="text-[12.5px] font-bold text-[#0A2E6E] tabular-nums">
            Showing {displayedDealers.length} of {filteredDealers.length} dealers
          </p>
          <p className="text-[11px] text-[#52698E]">
            {visibleCount < filteredDealers.length
              ? `Scroll down to fetch next ${Math.min(
                  PAGE_SIZE,
                  filteredDealers.length - displayedDealers.length
                )}`
              : 'All matching dealers loaded'}
          </p>
        </div>
        {onAddNewDealer && (
          <button
            type="button"
            onClick={onAddNewDealer}
            className="h-9 px-3 rounded-xl bg-[#0B357A] hover:bg-[#082860] active:scale-[0.98] text-white text-[12px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Shop</span>
          </button>
        )}
      </div>

      <div
        ref={listRef}
        onScroll={handleContainerScroll}
        className="flex-1 overflow-y-auto fs-scroll bg-white pb-28"
      >
        {groupedDealers.length === 0 ? (
          <div className="py-16 px-6 text-center text-[14px] text-[#52698E]">
            No dealers found.
          </div>
        ) : (
          <>
            {groupedDealers.map(([city, items]) => (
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
                  {items.map((dealer) => {
                    const key = dealer.shopName.trim().toLowerCase();
                    const isVisited = completedShopNames.has(key);
                    const isPlanned = plannedShopNames.has(key);

                    return (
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

                            <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                              {dealer.contactPerson && (
                                <p className="text-[12px] text-[#52698E] truncate">
                                  {dealer.contactPerson}
                                  {dealer.dealerTier ? ` · ${dealer.dealerTier}` : ''}
                                </p>
                              )}
                              {isVisited ? (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                                  Visited
                                </span>
                              ) : isPlanned ? (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-bold">
                                  Planned
                                </span>
                              ) : null}
                            </div>

                            <div className="mt-2.5 flex items-center justify-end gap-2">
                              {normalizeIndianPhoneNumbers(dealer.contactPhone).length > 0 && (
                                <a
                                  href={`tel:${normalizeIndianPhoneNumbers(dealer.contactPhone)[0]}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const phone = normalizeIndianPhoneNumbers(dealer.contactPhone)[0];
                                    recordDialAttempt({
                                      dealerId: dealer.id,
                                      dealerName: dealer.shopName,
                                      salesmanName: dealer.salesmanName,
                                      phone,
                                    });
                                    const count = getDealerCallStats(dealer.id, dealer.salesmanName).totalAttempts + 1;
                                    onNotify(`Opening dialer for ${phone} · Attempt #${count}. Other invalid / duplicate numbers were skipped.`);
                                  }}
                                  aria-label={`Call ${dealer.shopName}`}
                                  className="h-8 px-2.5 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] flex items-center gap-1 text-[11.5px] font-semibold transition-colors"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  <span>Call ({getDealerCallStats(dealer.id, dealer.salesmanName).totalAttempts})</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onQuickLogCall(dealer, 'completed');
                                }}
                                className="h-8 px-2.5 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0B6EF3] flex items-center gap-1 text-[11.5px] font-bold cursor-pointer transition-colors"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Add Visit</span>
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
                    );
                  })}
                </div>
              </div>
            ))}

            {/* 20-Item Scroll Pagination Sentinel */}
            {hasMoreForCurrentView ? (
              <div
                ref={loadMoreRef}
                className="px-4 py-4 flex flex-col items-center justify-center gap-2"
                aria-label="Loading more dealers"
              >
                {loadingMore ? (
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-[#0B6EF3]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      Fetching next{' '}
                      {Math.min(PAGE_SIZE, filteredDealers.length - displayedDealers.length)}{' '}
                      dealers...
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={triggerLoadMore}
                    className="h-9 px-4 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0B6EF3] text-[12.5px] font-bold cursor-pointer transition-colors"
                  >
                    Load next{' '}
                    {Math.min(PAGE_SIZE, filteredDealers.length - displayedDealers.length)}{' '}
                    dealers ({displayedDealers.length}/{filteredDealers.length})
                  </button>
                )}
              </div>
            ) : (
              <div className="px-4 py-4 text-center text-[12px] font-medium text-[#6B80A0]">
                Showing all {filteredDealers.length} dealers
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
