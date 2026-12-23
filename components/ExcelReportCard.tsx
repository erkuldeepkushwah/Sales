'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { downloadSalesExcel, type SalesReportInput } from '@/lib/sales-excel';

export default function ExcelReportCard({ input }: { input: Omit<SalesReportInput,'month'> }) {
  const [month,setMonth]=useState(()=>{const now=new Date();return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const download=async()=>{
    setBusy(true);setError('');
    try{
      // Keep download in the original click gesture; browsers may block async chunk imports.
      await downloadSalesExcel({...input,month});
    }catch(e){setError(e instanceof Error?e.message:'Excel download failed. Please try again.');}
    finally{setBusy(false);}
  };
  return (
    <div className="w-full p-3.5 rounded-2xl bg-white border border-[#DCE6F5] space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
          <FileSpreadsheet className="w-5 h-5"/>
        </div>
        <div className="min-w-0">
          <p className="text-[14px] font-bold text-[#0A2E6E]">Download Excel Report</p>
          <p className="text-[12px] text-[#52698E]">{input.viewer.isAdmin?'All salesmen monthly report':'My monthly sales report'}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex-1 min-w-[135px] text-[11px] font-semibold text-[#52698E]">
          Report month
          <input type="month" value={month} onChange={e=>setMonth(e.target.value)} className="block w-full mt-1 rounded-xl border border-[#DCE6F5] bg-[#F5F8FD] px-3 py-2 text-[13px] text-[#0A2E6E]" />
        </label>
        <button type="button" onClick={download} disabled={busy||!month} className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-[12px] font-bold disabled:opacity-50 cursor-pointer">
          <Download className="w-4 h-4"/>{busy?'Preparing…':'Download Excel (.xlsx)'}
        </button>
      </div>
      <p className="text-[11px] text-[#52698E]">
        Includes Summary, odometer readings, GPS codes, shop photo URL &amp; fuel bill URL in .xlsx format.
      </p>
      {error&&<p role="alert" className="text-[12px] text-red-700">{error}</p>}
    </div>
  );
}
