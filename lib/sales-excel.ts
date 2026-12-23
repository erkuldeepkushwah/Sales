import type { CallLogRecord, DealerRecord, ExpenseRecord } from './types';
import { getFollowUpStatus, hasFollowUp } from './follow-ups';
import { writeXlsx, styles, type Cell, type Sheet } from './xlsx-writer';

export interface SalesReportInput {
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  salesmen?: string[];
  month: string;
  viewer: { name: string; mobile?: string; isAdmin: boolean };
}
const day = (value?: string) => {
  if (!value) return '';
  const iso=value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (iso) return iso;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0,10);
};
const serial = (value?: string): number | null => {
  const d=day(value);
  return d && d!=='1970-01-01' ? Date.parse(d+'T00:00:00Z')/86400000+25569 : null;
};
const num = (v: unknown) => Number.isFinite(Number(v)) ? Number(v) : 0;
const reading = (v: unknown) => v==null || v==='' || !Number.isFinite(Number(v)) ? null : Number(v);
const km = (e: ExpenseRecord) => {
  const a=reading(e.odoStartKm),b=reading(e.odoEndKm);
  if(a!=null&&b!=null&&b>=a) return b-a;
  return e.distanceKm!=null&&Number.isFinite(Number(e.distanceKm))&&Number(e.distanceKm)>0 ? Number(e.distanceKm) : 0;
};
const normalize = (value?: string) => (value||'').trim().toLowerCase().replace(/\s+/g,' ');
const label = (value?: string) => value?.trim() || 'Unassigned';
const phone = (value?: string) => (value||'').replace(/\D/g,'').slice(-10);
const money = (value:number): Cell => ({value,style:styles.money});
const date = (value?:string):Cell=>({value:serial(value),style:styles.date});
const count = (value:number,formula:string,style=styles.text):Cell=>({value,formula,style});
const ratio = (a:number,b:number,formula:string):Cell=>({value:b?a/b:'n.a.',formula,style:styles.percent});
const isOrder = (c:CallLogRecord) => num(c.orderValuePreGst)>0 || c.callOutcome==='Order Booked';
const isLead = (c:CallLogRecord) => c.callOutcome==='Follow-Up Needed'||c.callOutcome==='Hot Lead / Quote Sent';
const isComplete = (c:CallLogRecord) => c.visitStatus!=='planned';
const validDue = (c:CallLogRecord) => !!serial(c.followUpDate);
function metadata(value?:string):Record<string,unknown>{
  try{const parsed=JSON.parse(value||'');return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{};}catch{return {};}
}
const field=(data:Record<string,unknown>,key:string)=>typeof data[key]==='string'?data[key] as string:undefined;
const mapLink = (coords?:string):Cell => {
  if (!coords?.trim()) return '';
  const values=coords.split(',').map(v=>Number(v.trim()));
  if(values.length!==2||!values.every(Number.isFinite)||Math.abs(values[0])>90||Math.abs(values[1])>180)return '';
  const url='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(values.join(','));
  return {value:url,link:url,style:styles.link};
};

export function createSalesExcel(input:SalesReportInput):Uint8Array<ArrayBuffer>{
  const {viewer,month}=input;
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('Select a valid month.');
  if(!viewer.isAdmin&&!viewer.name.trim())throw new Error('Salesman profile not available.');
  const own=(record:{salesmanName:string;salesmanMobile?:string})=>{
    if(viewer.isAdmin)return true;
    const known=phone(record.salesmanMobile),mine=phone(viewer.mobile);
    return known&&mine ? known===mine : normalize(record.salesmanName)===normalize(viewer.name);
  };
  const inMonth=(value?:string)=>day(value).startsWith(month+'-');
  const dealers=input.dealers.filter(own);
  const allCalls=input.callLogs.filter(own).map(c=>{
    const extra=metadata(c.remarks);
    return {...c,gpsLocation:c.gpsLocation||field(extra,'GPS_Location')||field(extra,'Geo_Location')||'',shopPhoto:c.shopPhoto||field(extra,'Shop_Photo')};
  });
  const allExpenses=input.expenses.filter(own).map(e=>{
    const extra=metadata(e.remarks);
    return {...e,odoStartKm:reading(e.odoStartKm)??reading(extra.Odo_Start_KM),odoEndKm:reading(e.odoEndKm)??reading(extra.Odo_End_KM),gpsCheckIn:e.gpsCheckIn||field(extra,'GPS_CheckIn'),odoBillPhoto:e.odoBillPhoto||field(extra,'Odo_Bill_Photo')};
  });
  const calls=allCalls.filter(c=>inMonth(c.visitDate));
  // The follow-up report uses the due month, including appointments from earlier visits.
  const followups=allCalls.filter(c=>hasFollowUp(c)&&validDue(c)&&inMonth(c.followUpDate));
  const expenses=allExpenses.filter(e=>inMonth(e.expenseDate));
  const names=new Map<string,string>();
  const addName=(name?:string)=>{const n=label(name);if(!names.has(normalize(n)))names.set(normalize(n),n);};
  if(viewer.isAdmin){input.salesmen?.forEach(addName);[...dealers,...allCalls,...allExpenses].forEach(r=>addName(r.salesmanName));}
  else addName(viewer.name);
  const canonical=(name?:string)=>viewer.isAdmin?(names.get(normalize(label(name)))||label(name)):viewer.name;
  const title=viewer.isAdmin?'All salesmen monthly report':viewer.name+' monthly report';
  const period=new Date(month+'-01T00:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const subtitle=period+' | '+(viewer.isAdmin?'Admin Summary':'Summary');
  const photos:Sheet={name:'Photos',title:'Captured verification photos',subtitle:'Photos stored in the app as image data are included here.',headers:['Photo ID','Record ID','Type','Photo'],widths:[15,22,23,45],rows:[],images:[]};
  const photoRefs=new Map<string,Cell>();
  const photo=(source:string|undefined,id:string,kind:string):Cell=>{
    if(!source)return '';
    if(/^https?:\/\//i.test(source))return {value:source,link:source,style:styles.link};
    const match=source.match(/^data:image\/(jpeg|jpg|png);base64,([A-Za-z0-9+/=\s]+)$/i);
    if(match){
      // Deduplicate photos when an expense is also linked from a visit.
      const key=kind+'|'+id+'|'+source;
      const existing=photoRefs.get(key);if(existing)return existing;
      try {
        const bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));
        const row=photos.rows.length+6,photoId='P'+(photos.rows.length+1);
        photos.rows.push([photoId,id,kind,'']);
        photos.images!.push({row,bytes,extension:match[1].toLowerCase()==='png'?'png':'jpg'});
        const ref:Cell={value:'View photo '+photoId,link:"#'Photos'!A"+row,style:styles.link};
        photoRefs.set(key,ref);return ref;
      }catch{/* Keep text if the saved image cannot be decoded. */}
    }
    return source.length<=32767?source:'Saved photo is not a supported JPEG/PNG image or URL';
  };

  // Expenses are the authoritative source of tour odometer readings, expense GPS & bill photo.
  // Match exact salesman+date+route first; if no route match exists, fall back to same salesman+date.
  const tourKey=(name:string,dateValue:string,route?:string)=>normalize(canonical(name))+'|'+day(dateValue)+'|'+normalize(route);
  const dayKey=(name:string,dateValue:string)=>normalize(canonical(name))+'|'+day(dateValue);
  const tours=new Map<string,ExpenseRecord[]>();
  const dayTours=new Map<string,ExpenseRecord[]>();
  for(const e of expenses){
    const key=tourKey(e.salesmanName,e.expenseDate,e.tourRouteName);
    const group=tours.get(key)||[];group.push(e);tours.set(key,group);
    const dKey=dayKey(e.salesmanName,e.expenseDate);
    const dGroup=dayTours.get(dKey)||[];dGroup.push(e);dayTours.set(dKey,dGroup);
  }
  const routeUrl = (fromVal?: string, toVal?: string): Cell => {
    const o = (fromVal || '').trim();
    const d = (toVal || '').trim();
    if (!o && !d) return '';
    const url =
      o && d
        ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(o)}&destination=${encodeURIComponent(d)}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d || o)}`;
    return { value: url, link: url, style: styles.link };
  };
  const visitRows:Cell[][]=calls.map((c,i)=>{
    const exact=tours.get(tourKey(c.salesmanName,c.visitDate,c.tourRouteName))||[];
    const sameDay=dayTours.get(dayKey(c.salesmanName,c.visitDate))||[];
    const related=exact.length?exact:sameDay;
    const readings=related.filter(e=>reading(e.odoStartKm)!=null&&reading(e.odoEndKm)!=null);
    const withEvidence=related.filter(e=>Boolean(e.gpsCheckIn||e.odoBillPhoto));
    const e=readings.length===1?readings[0]:related.length===1?related[0]:withEvidence.length===1?withEvidence[0]:undefined;
    const r=i+6;
    const explicitConverted = c.converted === 'Yes' || c.converted === 'No' ? c.converted : null;
    const convertedValue = explicitConverted ?? (isComplete(c) && isOrder(c) ? 'Yes' : 'No');
    const verificationStatus = c.gpsLocation && c.shopPhoto ? 'Verified' : c.gpsLocation || c.shopPhoto ? 'Partial' : 'Pending';
    const tourDist = e ? (reading(e.odoStartKm)!=null&&reading(e.odoEndKm)!=null ? km(e) : (e.distanceKm!=null ? num(e.distanceKm) : null)) : null;
    return [c.callId,date(c.visitDate),canonical(c.salesmanName),c.shopName,c.cityDistrict,c.stateCode||'',c.tourRouteName,c.dealerType,c.visitStatus==='planned'?'Planned':'Completed',c.liveDemoShown,c.callOutcome,
      explicitConverted ? explicitConverted : {value:convertedValue,formula:`IF(AND(I${r}="Completed",OR(M${r}>0,K${r}="Order Booked")),"Yes","No")`},money(num(c.orderValuePreGst)),money(num(c.paymentCollected)),c.paymentMode,c.itemsOrdered,c.dispatchSent||'',date(c.followUpDate),c.nextAction,c.gpsLocation||'',mapLink(c.gpsLocation),photo(c.shopPhoto,c.callId,'Shop photo'),
      reading(e?.odoStartKm),reading(e?.odoEndKm),tourDist,e?.gpsCheckIn||'',photo(e?.odoBillPhoto,e?.expenseId||'','Fuel / bill photo'),c.callNotes||c.remarks||'',
      c.routeFrom||'',c.routeFromGeo||'',c.routeTo||'',c.routeToGeo||'',c.distanceKm!=null?num(c.distanceKm):null,routeUrl(c.routeFromGeo||c.routeFrom,c.routeToGeo||c.routeTo),verificationStatus];
  });
  const visitSheet:Sheet={name:'Visits',title:'Visit and order details',subtitle:period+' | Includes readings, GPS codes, shop photo URL, fuel bill photo URL, route, and verification.',headers:['Visit ID','Date','Salesman','Shop','City','State','Route','Dealer type','Visit status','Live demo','Outcome','Converted','Order value (INR)','Collection (INR)','Payment mode','Items ordered','Dispatch','Follow-up date','Next action','Visit GPS / geocode','Map URL','Shop photo URL','Tour odo start (KM)','Tour odo end (KM)','Tour distance (KM)','Expense GPS','Fuel bill photo URL','Notes','Route from','From geo code','Route to','To geo code','Distance (KM)','Route map URL','Verification'],widths:[17,17,31,28,18,13,22,19,17,15,24,15,20,20,18,28,15,20,28,26,36,36,19,19,19,26,36,32,22,22,22,22,15,36,16],rows:visitRows,tableName:'VisitsTable'};
  const expenseRows:Cell[][]=expenses.map((e,i)=>{
    const r=i+6,start=reading(e.odoStartKm),end=reading(e.odoEndKm);
    return [e.expenseId,date(e.expenseDate),canonical(e.salesmanName),e.category,e.tourRouteName||'',e.stateCode||'',money(num(e.amount)),start,end,count(km(e),`IF(OR(H${r}="",I${r}=""),IF(U${r}="",0,U${r}),MAX(0,I${r}-H${r}))`,styles.number),money(num(e.fuelExpense)),money(num(e.hotelFoodExpense)),e.gpsCheckIn||'',mapLink(e.gpsCheckIn),photo(e.odoBillPhoto,e.expenseId,'Fuel / bill photo'),e.remarks||'',
      e.routeFrom||'',e.routeFromGeo||'',e.routeTo||'',e.routeToGeo||'',e.distanceKm!=null?num(e.distanceKm):null,routeUrl(e.routeFromGeo||e.routeFrom,e.routeToGeo||e.routeTo)];
  });
  const expenseSheet:Sheet={name:'Expenses',title:'Expenses and travel readings',subtitle:period+' | Includes odometer readings, GPS code, map URL, fuel bill photo URL, and route pins.',headers:['Expense ID','Date','Salesman','Category','Route','State','Amount (INR)','Odo start (KM)','Odo end (KM)','Distance (KM)','Fuel (INR)','Food / hotel (INR)','GPS / geocode','Map URL','Fuel bill photo URL','Remarks','Route from','From geo code','Route to','To geo code','Pin distance (KM)','Route map URL'],widths:[17,17,31,23,23,12,20,19,19,19,18,20,27,36,36,32,22,22,22,22,18,36],rows:expenseRows,tableName:'ExpensesTable'};
  const followupSheet:Sheet={name:'Follow-ups',title:'Follow-up schedule',subtitle:period+' | Scheduled due dates and recorded follow-up status.',headers:['Visit ID','Salesman','Shop','Visit date','Due date','Call outcome','Next action','Status','GPS / geocode','Shop photo URL'],widths:[17,31,28,19,19,24,32,18,27,36],rows:followups.map(c=>[c.callId,canonical(c.salesmanName),c.shopName,date(c.visitDate),date(c.followUpDate),c.callOutcome,c.nextAction,getFollowUpStatus(c),c.gpsLocation||'',photo(c.shopPhoto,c.callId,'Shop photo')]),tableName:'FollowupsTable'};
  const dealerSheet:Sheet={name:'Dealer Counts',title:'Assigned dealer counts',subtitle:'Current dealer master assignments (all dates).',headers:['Salesman','Assigned dealers'],widths:[34,25],rows:Array.from(names.values()).sort((a,b)=>a.localeCompare(b)).map(name=>[name,dealers.filter(d=>canonical(d.salesmanName)===name).length]),tableName:'DealerCountsTable'};
  const dealerVerificationSheet:Sheet={name:'Dealer Verification',title:'Shop / dealer verification',subtitle:'Current dealer master verification. GPS without verification date may be a legacy location.',headers:['Dealer ID','Shop','Salesman','City','State','GPS / geocode','Map URL','Shop photo URL','Verified date','Verification'],widths:[18,28,25,20,12,25,35,35,20,22],rows:dealers.map(d=>[d.dealerId,d.shopName,canonical(d.salesmanName),d.cityDistrict,d.stateCode,d.shopLatLong,mapLink(d.shopLatLong),photo(d.shopPhoto,d.dealerId,'Dealer shop photo'),date(d.verifiedAt),d.verifiedAt&&d.shopPhoto&&d.shopLatLong?'Verified':'Not verified']),tableName:'DealerVerificationTable'};
  const summaryRows:Cell[][]=[];
  const stats=(name:string)=>{
    const c=calls.filter(v=>canonical(v.salesmanName)===name&&isComplete(v));
    const e=expenses.filter(v=>canonical(v.salesmanName)===name);
    const f=followups.filter(v=>canonical(v.salesmanName)===name);
    const pendingF=f.filter(v=>getFollowUpStatus(v)!=='Completed');
    const convert=c.filter(isOrder);
    const orderBooked=c.filter(v=>v.callOutcome==='Order Booked'||num(v.orderValuePreGst)>0);
    const distinctShops=new Set(orderBooked.map(v=>normalize(v.shopName)).filter(Boolean)).size;
    return {dealers:dealers.filter(d=>canonical(d.salesmanName)===name).length,visits:c.length,leads:c.filter(isLead).length,demos:c.filter(v=>v.liveDemoShown==='Yes').length,orders:convert.length,newConversions:convert.filter(v=>v.dealerType==='New').length,order:c.reduce((s,v)=>s+num(v.orderValuePreGst),0),collection:c.reduce((s,v)=>s+num(v.paymentCollected),0),expenses:e.reduce((s,v)=>s+num(v.amount),0),distance:e.reduce((s,v)=>s+km(v),0),followups:f.length,pendingFollowups:pendingF.length,convertedDealers:distinctShops};
  };
  if(!viewer.isAdmin){
    const completedCalls=calls.filter(isComplete);
    const booked=completedCalls.filter(isOrder);
    const convertedShops=new Set<string>();
    const expenseForVisit=(c:CallLogRecord)=>{
      const sameDay=expenses.filter(e=>day(e.expenseDate)===day(c.visitDate));
      const exact=sameDay.filter(e=>normalize(e.tourRouteName)===normalize(c.tourRouteName));
      const related=exact.length?exact:sameDay;
      const readings=related.filter(e=>reading(e.odoStartKm)!=null||reading(e.odoEndKm)!=null);
      const selected=readings.length?readings:related;
      return selected.length?{
        start:reading(selected[0].odoStartKm),
        end:reading(selected[selected.length-1].odoEndKm),
        gps:selected.find(e=>e.gpsCheckIn)?.gpsCheckIn||'',
        bill:selected.find(e=>e.odoBillPhoto)?.odoBillPhoto||'',
        distance:selected.reduce((sum,e)=>sum+km(e),0)
      }:null;
    };
    const imageLink=(value?:string):Cell=>value&&(value.startsWith('https://')||value.startsWith('http://'))?{value,link:value,style:styles.link}:value||'';
    const visitRows:Cell[][]=calls.map(c=>{
      const shopKey=normalize(c.shopName);
      const explicit=c.converted==='Yes'||c.converted==='No'?c.converted:null;
      const converted=explicit??(isComplete(c)&&isOrder(c)&&!convertedShops.has(shopKey)?'Yes':'No');
      if(isComplete(c)&&isOrder(c)&&shopKey)convertedShops.add(shopKey);
      const tour=expenseForVisit(c);
      return [
        c.callId,date(c.visitDate),c.shopName,c.cityDistrict,c.tourRouteName||'',
        c.distanceKm!=null?num(c.distanceKm):(tour?.distance||0),date(c.followUpDate),converted,
        c.liveDemoShown||'',c.callOutcome||'',money(num(c.orderValuePreGst)),money(num(c.paymentCollected)),
        c.gpsLocation||'',mapLink(c.gpsLocation),imageLink(c.shopPhoto),
        tour?.start??'',tour?.end??'',tour?.gps||'',mapLink(tour?.gps),imageLink(tour?.bill),
        c.routeFrom||'',c.routeFromGeo||'',c.routeTo||'',c.routeToGeo||'',routeUrl(c.routeFromGeo||c.routeFrom,c.routeToGeo||c.routeTo)
      ];
    });
    const expenseRows:Cell[][]=expenses.map(e=>[
      e.expenseId,date(e.expenseDate),e.category,money(num(e.amount)),
      {value:km(e),style:styles.number},e.tourRouteName||e.remarks||'',
      reading(e.odoStartKm)??'',reading(e.odoEndKm)??'',e.gpsCheckIn||'',mapLink(e.gpsCheckIn),
      imageLink(e.odoBillPhoto),e.routeFrom||'',e.routeFromGeo||'',e.routeTo||'',e.routeToGeo||'',
      routeUrl(e.routeFromGeo||e.routeFrom,e.routeToGeo||e.routeTo)
    ]);
    const followupRows:Cell[][]=followups.map(f=>[
      f.callId,date(f.visitDate),f.shopName,f.callOutcome||'',date(f.followUpDate),f.nextAction||'',getFollowUpStatus(f),
      f.gpsLocation||'',mapLink(f.gpsLocation),imageLink(f.shopPhoto)
    ]);
    const totalOrder=completedCalls.reduce((sum,v)=>sum+num(v.orderValuePreGst),0);
    const totalCollection=completedCalls.reduce((sum,v)=>sum+num(v.paymentCollected),0);
    const totalExpenses=expenses.reduce((sum,v)=>sum+num(v.amount),0);
    const totalDistance=expenses.reduce((sum,v)=>sum+km(v),0);
    const pendingFollowups=followups.filter(f=>getFollowUpStatus(f)==='Pending').length;
    const summaryRows:Cell[][]=[
      ['Follow-up leads',count(completedCalls.filter(isLead).length,'COUNTIF(Visits!J7:J1048576,"Follow-Up Needed")+COUNTIF(Visits!J7:J1048576,"Hot Lead / Quote Sent")')],
      ['Visits',count(calls.length,'COUNTA(Visits!A7:A1048576)')],
      ['Converted visits',count(booked.length,'COUNTIF(Visits!H7:H1048576,"Yes")')],      ['Live demos',count(completedCalls.filter(v=>v.liveDemoShown==='Yes').length,'COUNTIF(Visits!I7:I1048576,"Yes")')],
      ['Orders',count(booked.length,'COUNTIF(Visits!H7:H1048576,"Yes")')],
      ['Order value (₹)',count(totalOrder,'SUM(Visits!K7:K1048576)',styles.money)],
      ['Collection (₹)',count(totalCollection,'SUM(Visits!L7:L1048576)',styles.money)],
      ['Expenses (₹)',count(totalExpenses,'SUM(Expenses!D7:D1048576)',styles.money)],
      ['Distance (KM)',count(totalDistance,'SUM(Expenses!E7:E1048576)',styles.number)],
      ['Net collection after expenses (₹)',count(totalCollection-totalExpenses,'B15-B16',styles.money)],
      ['Pending follow-ups',count(pendingFollowups,'COUNTIF(\'Follow-ups\'!G7:G1048576,"Pending")')],
      ['Converted dealers',convertedShops.size],
      ['Dealer conversion rate',ratio(convertedShops.size,calls.length,'IFERROR(B20/B10,"n.a.")')]
    ];
    const summarySheet:Sheet={
      name:'Summary',title:viewer.name+' monthly report',subtitle:'Summary',
      titleRow:2,subtitleRow:3,headerRow:8,firstColumn:1,freezeRows:0,freezeColumns:0,titleHeight:18,subtitleHeight:18,headerHeight:16,metaHeight:16,rowHeight:14.1,widths:[42,24],
      metaRows:[{row:5,cells:['Salesman',{value:viewer.name,style:styles.metaValue}]},{row:6,cells:['Month',{value:period,style:styles.metaValue}]}],
      rows:summaryRows,noteStartRow:23,tableName:'SalesmanSummaryTable',
      headers:['Metric','Result'],
      notes:['Converted dealers counts distinct shops with an Order Booked visit. Enter follow-up Visit ID to pull visit details.']
    };
    const compactVisits:Sheet={
      name:'Visits',title:viewer.name+' visit details',subtitle:'Visits',
      titleRow:2,subtitleRow:3,headerRow:6,firstColumn:1,freezeRows:6,freezeColumns:0,titleHeight:18,subtitleHeight:18,headerHeight:16,metaHeight:16,rowHeight:15.95,
      headers:['Visit ID','Date','Dealer / shop','City','Route','Distance (KM)','Follow-up date','Converted','Live demo','Outcome','Order value (₹)','Collection (₹)','GPS / geo code','Google Maps URL','Shop image URL / data','Odo start (KM)','Odo end (KM)','Tour GPS / geo code','Tour Maps URL','Fuel bill image URL / data','Route from','From geo code','Route to','To geo code','Route map URL'],
      widths:[17,18,27,18,20,16,22,16,16,22,22,21,25,36,36,17,17,25,36,36,22,22,22,22,36],
      rows:visitRows,tableName:'VisitsTable'
    };
    const compactExpenses:Sheet={
      name:'Expenses',title:viewer.name+' expenses',subtitle:'Expenses',
      titleRow:2,subtitleRow:3,headerRow:6,firstColumn:1,freezeRows:6,freezeColumns:0,titleHeight:18,subtitleHeight:18,headerHeight:16,metaHeight:16,rowHeight:15.95,
      headers:['Expense ID','Date','Category','Amount (₹)','Distance (KM)','Route / remarks','Odo start (KM)','Odo end (KM)','GPS / geo code','Google Maps URL','Fuel bill image URL / data','Route from','From geo code','Route to','To geo code','Route map URL'],
      widths:[17,18,22,20,20,27,17,17,25,36,36,22,22,22,22,36],
      rows:expenseRows,tableName:'ExpensesTable'
    };
    const compactFollowups:Sheet={
      name:'Follow-ups',title:viewer.name+' follow-ups',subtitle:'Follow-ups',
      titleRow:2,subtitleRow:3,headerRow:6,firstColumn:1,freezeRows:6,freezeColumns:0,titleHeight:18,subtitleHeight:18,headerHeight:16,metaHeight:16,rowHeight:15.95,
      headers:['Visit ID','Visit date','Dealer / shop','Outcome','Due date','Next action','Status','GPS / geo code','Google Maps URL','Shop image URL / data'],
      widths:[17,18,27,22,20,36,17,25,36,36],
      rows:followupRows,tableName:'FollowupsTable'
    };
    return writeXlsx([summarySheet,compactVisits,compactExpenses,compactFollowups]);
  }
  // Use table references so the downloaded workbook also recalculates when users add rows.
  const completed=(nameRef:string)=>`VisitsTable[Salesman],${nameRef},VisitsTable[Visit status],"Completed"`;
  const expenseRef=(nameRef:string)=>`ExpensesTable[Salesman],${nameRef}`;
  const visitSum=(col:string,nameRef:string)=>`SUMIFS(VisitsTable[${col}],${completed(nameRef)})`;
  const expenseSum=(col:string,nameRef:string)=>`SUMIFS(ExpensesTable[${col}],${expenseRef(nameRef)})`;
  const formulaCells=(name:string,nameRef:string)=>{
    const s=stats(name),v=completed(nameRef);
    return [
      count(s.dealers,`SUMIF(DealerCountsTable[Salesman],${nameRef},DealerCountsTable[Assigned dealers])`),
      count(s.visits,`COUNTIFS(${v})`),
      count(s.leads,`COUNTIFS(${v},VisitsTable[Outcome],"Follow-Up Needed")+COUNTIFS(${v},VisitsTable[Outcome],"Hot Lead / Quote Sent")`),
      count(s.demos,`COUNTIFS(${v},VisitsTable[Live demo],"Yes")`),
      count(s.orders,`COUNTIFS(${v},VisitsTable[Converted],"Yes")`),
      count(s.newConversions,`COUNTIFS(${v},VisitsTable[Converted],"Yes",VisitsTable[Dealer type],"New")`),
      count(s.order,visitSum('Order value (INR)',nameRef),styles.money),
      count(s.collection,visitSum('Collection (INR)',nameRef),styles.money),
      count(s.expenses,expenseSum('Amount (INR)',nameRef),styles.money),
      count(s.distance,expenseSum('Distance (KM)',nameRef),styles.number),
      count(s.followups,`COUNTIF(FollowupsTable[Salesman],${nameRef})`),
      count(s.collection-s.expenses,`${visitSum('Collection (INR)',nameRef)}-${expenseSum('Amount (INR)',nameRef)}`,styles.money),
      ratio(s.orders,s.visits,`IFERROR(COUNTIFS(${v},VisitsTable[Converted],"Yes")/COUNTIFS(${v}),"n.a.")`)
    ];
  };
  const adminHeaders=['Assigned dealers','Visits','Follow-up leads','Live demos','Orders','New dealer conversions','Order value (₹)','Collection (₹)','Expenses (₹)','Distance (KM)','Follow-ups due','Net collection (₹)','Order conversion %'];
  let summary:Sheet;
  if(viewer.isAdmin){
    Array.from(names.values()).sort((a,b)=>a.localeCompare(b)).forEach((name,i)=>summaryRows.push([name,...formulaCells(name,'A'+(i+6))]));
    const totals=Array.from({length:12},(_,i)=>summaryRows.reduce((sum,row)=>{
      const c=row[i+1];return sum+(typeof c==='object'&&c!==null?num(c.value):num(c));
    },0));
    const footer:Cell[]=['TOTAL',...totals.map((v,i)=>count(v,`SUM(AdminSummaryTable[${adminHeaders[i]}])`,i===6||i===7||i===8||i===11?styles.money:i===9?styles.number:styles.text)),ratio(totals[4],totals[1],'IFERROR(SUM(AdminSummaryTable[Orders])/SUM(AdminSummaryTable[Visits]),"n.a.")')];
    summary={
      name:'Admin Summary',
      title:'All salesmen monthly report',
      subtitle:'Admin Summary',
      metaRows:[{row:3,cells:['Report month',period]}],
      headers:['Salesman',...adminHeaders],
      widths:[35,19,14,18,16,15,23,20,20,20,17,17,21,20],
      rows:summaryRows,
      tableName:'AdminSummaryTable',
      footer,
      notes:[
        'Assigned dealers are an all-time snapshot; other metrics use the selected month. Follow-ups due count scheduled dates.',
        'Distance uses end minus start odometer readings (or map pin KM when odometer is blank). Visit GPS, shop photo URL, and fuel bill photo URL are in the detail tabs.'
      ]
    };
  }else{
    const nameRef='"'+viewer.name.replace(/"/g,'""')+'"';
    const v=completed(nameRef);
    const s=stats(viewer.name);
    const salesmanRows:Cell[][]=[
      ['Follow-up leads',count(s.leads,`COUNTIFS(${v},VisitsTable[Outcome],"Follow-Up Needed")+COUNTIFS(${v},VisitsTable[Outcome],"Hot Lead / Quote Sent")`,styles.text)],
      ['Visits',count(s.visits,`COUNTIFS(${v})`,styles.text)],
      ['Converted visits',count(s.orders,`COUNTIFS(${v},VisitsTable[Converted],"Yes")`,styles.text)],
      ['Live demos',count(s.demos,`COUNTIFS(${v},VisitsTable[Live demo],"Yes")`,styles.text)],
      ['Orders',count(s.orders,`COUNTIFS(${v},VisitsTable[Converted],"Yes")`,styles.text)],
      ['Order value (₹)',count(s.order,visitSum('Order value (INR)',nameRef),styles.money)],
      ['Collection (₹)',count(s.collection,visitSum('Collection (INR)',nameRef),styles.money)],
      ['Expenses (₹)',count(s.expenses,expenseSum('Amount (INR)',nameRef),styles.money)],
      ['Distance (KM)',count(s.distance,expenseSum('Distance (KM)',nameRef),styles.number)],
      ['Net collection after expenses (₹)',count(s.collection-s.expenses,`${visitSum('Collection (INR)',nameRef)}-${expenseSum('Amount (INR)',nameRef)}`,styles.money)],
      ['Pending follow-ups',count(s.pendingFollowups,`COUNTIFS(FollowupsTable[Salesman],${nameRef},FollowupsTable[Status],"<>Completed")`,styles.text)],
      ['Converted dealers',s.convertedDealers],
      ['Dealer conversion rate',ratio(s.convertedDealers,s.dealers,s.dealers?`${s.convertedDealers}/${s.dealers}`:'"n.a."')],
    ];
    summary={
      name:'Summary',
      title,
      subtitle:'Summary',
      metaRows:[
        {row:3,cells:['Salesman',viewer.name]},
        {row:4,cells:['Month',period]},
      ],
      headers:['Metric','Result'],
      widths:[40,28],
      rows:salesmanRows,
      tableName:'SalesSummaryTable',
      notes:[
        'Converted dealers counts distinct shops with an Order Booked visit. Enter follow-up Visit ID to pull visit details.',
        'Readings (odometer start/end, KM), GPS codes, shop photo URLs, and fuel bill photo URLs are included in the Visits, Expenses, Follow-ups, and Dealer Verification tabs.'
      ]
    };
  }
  return writeXlsx([summary,visitSheet,expenseSheet,followupSheet,dealerSheet,dealerVerificationSheet,...(photos.rows.length?[photos]:[])]);
}

export async function downloadSalesExcel(input:SalesReportInput){
  const bytes=createSalesExcel(input);
  const blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const owner=input.viewer.isAdmin?'Admin-All-Salesmen':input.viewer.name.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'Salesman';
  const filename=`${owner}-${input.month}.xlsx`;

  // Android/iOS webviews may ignore <a download> for Blob URLs.
  // Use the native file-share sheet there so users can save the XLSX.
  const file=new File([blob],filename,{type:blob.type});
  if(typeof navigator!=='undefined' && typeof navigator.share==='function' &&
     typeof navigator.canShare==='function' && navigator.canShare({files:[file]})){
    try {
      await navigator.share({files:[file],title:filename});
      return;
    } catch (error) {
      // Some Android browsers expose Web Share but reject it with "Permission denied".
      // Keep user cancellation intentional; fall back for other share failures.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }

  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  link.style.display='none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),120000);
}