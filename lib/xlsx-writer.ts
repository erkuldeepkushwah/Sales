// Small OOXML writer for browser-side, dependency-free .xlsx downloads.
// All user-provided strings are inline text, so they cannot become formulas.
export type Cell = string | number | null | undefined | {
  value: string | number | null;
  formula?: string;
  style?: number;
  link?: string;
};
export interface Sheet {
  name: string;
  title: string;
  subtitle: string;
  metaRows?: { row: number; cells: Cell[] }[];
  headers: string[];
  widths: number[];
  rows: Cell[][];
  footer?: Cell[];
  notes?: string[];
  tableName?: string;
  images?: { row: number; bytes: Uint8Array; extension: 'jpg' | 'png' }[];
  titleRow?: number; subtitleRow?: number; headerRow?: number; firstColumn?: number; freezeRows?: number; freezeColumns?: number; noteStartRow?: number; titleHeight?: number; subtitleHeight?: number; headerHeight?: number; metaHeight?: number; rowHeight?: number;
}
export const styles = { text: 0, title: 1, subtitle: 2, header: 3, date: 4, money: 5, percent: 6, link: 7, number: 8, metaValue: 9 };
const enc = new TextEncoder();
const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships';
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
export function column(i: number): string {
  let name = '';
  for (i++; i > 0; i = Math.floor((i - 1) / 26)) name = String.fromCharCode(65 + (i - 1) % 26) + name;
  return name;
}

const crcTable = Uint32Array.from({length: 256}, (_, i) => {
  for (let j=0;j<8;j++) i=(i&1) ? 0xedb88320 ^ (i>>>1) : i>>>1;
  return i>>>0;
});
function crc32(bytes: Uint8Array) {
  let c=0xffffffff;
  for(const b of bytes) c=crcTable[(c^b)&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
}
function zip(files: Map<string, Uint8Array>): Uint8Array<ArrayBuffer> {
  const chunks: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset=0, centralSize=0;
  for(const [path, bytes] of files) {
    const name=enc.encode(path), crc=crc32(bytes);
    const header=new Uint8Array(30+name.length), h=new DataView(header.buffer);
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);
    h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,bytes.length,true);
    h.setUint32(22,bytes.length,true);h.setUint16(26,name.length,true);header.set(name,30);
    const entry=new Uint8Array(46+name.length), e=new DataView(entry.buffer);
    e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);
    e.setUint16(8,0x800,true);e.setUint16(14,0x21,true);e.setUint32(16,crc,true);
    e.setUint32(20,bytes.length,true);e.setUint32(24,bytes.length,true);e.setUint16(28,name.length,true);
    e.setUint32(42,offset,true);entry.set(name,46);
    chunks.push(header,bytes);central.push(entry);offset+=header.length+bytes.length;centralSize+=entry.length;
  }
  const end=new Uint8Array(22), d=new DataView(end.buffer);
  d.setUint32(0,0x06054b50,true);d.setUint16(8,files.size,true);d.setUint16(10,files.size,true);
  d.setUint32(12,centralSize,true);d.setUint32(16,offset,true);
  const result=new Uint8Array(offset+centralSize+22);let pos=0;
  for(const part of [...chunks,...central,end]) {result.set(part,pos);pos+=part.length;}
  return result;
}

const stylesheet = `<styleSheet xmlns="${ns}">
<numFmts count="3"><numFmt numFmtId="164" formatCode="dd mmm yyyy"/><numFmt numFmtId="165" formatCode="&quot;₹&quot;#,##0.00"/><numFmt numFmtId="166" formatCode="#,##0.00"/></numFmts>
<fonts count="4"><font><sz val="10"/><color rgb="FF17324D"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF0A2E6E"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><u/><sz val="10"/><color rgb="FF0563C1"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0A2E6E"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="10">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>\n</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>
</styleSheet>`;

export function writeXlsx(sheets: Sheet[]): Uint8Array<ArrayBuffer> {
  const files=new Map<string,Uint8Array>();
  const put=(name:string, content:string|Uint8Array)=>files.set(name,typeof content==='string'?enc.encode(declaration+content):content);
  const overrides:string[] = [];
  const override=(path:string,type:string)=>overrides.push(`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`);
  const relationship=(id:string,type:string,target:string,external=false)=>`<Relationship Id="${id}" Type="${rel}/${type}" Target="${xml(target)}"${external?' TargetMode="External"':''}/>`;
  const relationships=(items:string[])=>`<Relationships xmlns="${pkg}">${items.join('')}</Relationships>`;
  put('_rels/.rels',relationships([relationship('rId1','officeDocument','xl/workbook.xml')]));
  put('xl/styles.xml',stylesheet);override('xl/styles.xml','spreadsheetml.styles');
  put('xl/workbook.xml',`<workbook xmlns="${ns}" xmlns:r="${rel}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${xml(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>`);
  override('xl/workbook.xml','spreadsheetml.sheet.main');
  put('xl/_rels/workbook.xml.rels',relationships([...sheets.map((_,i)=>relationship(`rId${i+1}`,'worksheet',`worksheets/sheet${i+1}.xml`)),relationship(`rId${sheets.length+1}`,'styles','styles.xml')]));
  sheets.forEach((sheet,index)=>{
    const n=index+1, firstColumn=sheet.firstColumn??1, titleRow=sheet.titleRow??1, subtitleRow=sheet.subtitleRow??2, headerRow=sheet.headerRow??5, freezeRows=sheet.freezeRows??(headerRow-1), freezeColumns=sheet.freezeColumns??(firstColumn-1), last=column(firstColumn+sheet.headers.length-2), first=column(firstColumn-1), sheetRows=sheet.rows;
    const endRow=headerRow+Math.max(1,sheetRows.length), range=`${first}${headerRow}:${last}${endRow}`;
    const links:string[]=[], refs:string[]=[];
    const cell=(value:Cell,r:number,c:number,style=0)=>{
      const ref=column(c)+r, v=typeof value==='object'&&value!==null?value:{value};
      const data=v.value;
      const st='style' in v && v.style!=null?v.style:style;
      if('link' in v && v.link) {
        if(v.link.startsWith('#'))links.push(`<hyperlink ref="${ref}" location="${xml(v.link.slice(1))}"/>`);
        else if(/^https?:\/\//i.test(v.link)){const id=`rId${refs.length+1}`;refs.push(relationship(id,'hyperlink',v.link,true));links.push(`<hyperlink ref="${ref}" r:id="${id}"/>`);}
      }
      if('formula' in v && v.formula) return `<c r="${ref}" s="${st}"${typeof data==='string'?' t="str"':''}><f>${xml(v.formula.replace(/^=/,''))}</f><v>${xml(String(data??''))}</v></c>`;
      if(data==null||data==='')return `<c r="${ref}" s="${st}"/>`;
      if(typeof data==='number'&&Number.isFinite(data))return `<c r="${ref}" s="${st}"><v>${data}</v></c>`;
      return `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xml(String(data).slice(0,32767))}</t></is></c>`;
    };
    const row=(r:number,cells:Cell[],style=0,height=18)=>`<row r="${r}" ht="${height}" customHeight="1">${cells.map((v,c)=>cell(v,r,c,style)).join('')}</row>`;
    const metaXml=(sheet.metaRows||[]).map(m=>row(m.row,[...Array.from({length:firstColumn-1},()=>'' as Cell), ...m.cells],0,sheet.metaHeight??20));
    const noteStart=sheet.noteStartRow??(endRow+(sheet.footer?2:1));
    const noteRows=(sheet.notes||[]).map((note,i)=>row(noteStart+i,[...Array.from({length:firstColumn-1},()=>'' as Cell), note],2,22));
    const lastRow=noteRows.length?noteStart+noteRows.length-1:endRow+(sheet.footer?1:0);
    const noteMerges=(sheet.notes||[]).map((_,i)=>`<mergeCell ref="${first}${noteStart+i}:${last}${noteStart+i}"/>`);
    const titleCells=[...Array.from({length:firstColumn-1},()=>'' as Cell), sheet.title];
    const subtitleCells=[...Array.from({length:firstColumn-1},()=>'' as Cell), sheet.subtitle];
    const headerCells=[...Array.from({length:firstColumn-1},()=>'' as Cell), ...sheet.headers];
    const rows=[row(titleRow,titleCells,1,sheet.titleHeight??26),row(subtitleRow,subtitleCells,2,sheet.subtitleHeight??22),...metaXml,row(headerRow,headerCells,3,sheet.headerHeight??32),...sheetRows.map((v,i)=>row(headerRow+i+1,[...Array.from({length:firstColumn-1},()=>'' as Cell), ...v],0,sheet.images?.some(im=>im.row===headerRow+i+1)?140:(sheet.rowHeight??30))),...(sheet.footer?[row(endRow+1,[...Array.from({length:firstColumn-1},()=>'' as Cell), ...sheet.footer],3,30)]:[]),...noteRows];
    let table='';
    if(sheet.tableName){
      const id=`rId${refs.length+1}`;refs.push(relationship(id,'table',`../tables/table${n}.xml`));
      table=`<tableParts count="1"><tablePart r:id="${id}"/></tableParts>`;
      put(`xl/tables/table${n}.xml`,`<table xmlns="${ns}" id="${n}" name="${sheet.tableName}" displayName="${sheet.tableName}" ref="${range}" totalsRowShown="0"><autoFilter ref="${range}"/><tableColumns count="${sheet.headers.length}">${sheet.headers.map((h,i)=>`<tableColumn id="${i+1}" name="${xml(h)}"/>`).join('')}</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`);
      override(`xl/tables/table${n}.xml`,'spreadsheetml.table');
    }
    const pane=freezeColumns||freezeRows?`<pane xSplit="${freezeColumns}" ySplit="${freezeRows}" topLeftCell="${column(freezeColumns)}${freezeRows+1}" activePane="bottomRight" state="frozen"/>`:'';
    let drawing='';
    if(sheet.images?.length){
      const id=`rId${refs.length+1}`;refs.push(relationship(id,'drawing',`../drawings/drawing${n}.xml`));
      drawing=`<drawing r:id="${id}"/>`;
      const imageRels:string[]=[];
      const anchors=sheet.images.map((im,i)=>{
        const imId=`rId${i+1}`, target=`image-${n}-${i+1}.${im.extension}`;
        put(`xl/media/${target}`,im.bytes);imageRels.push(relationship(imId,'image',`../media/${target}`));
        return `<xdr:oneCellAnchor><xdr:from><xdr:col>3</xdr:col><xdr:colOff>50000</xdr:colOff><xdr:row>${im.row-1}</xdr:row><xdr:rowOff>50000</xdr:rowOff></xdr:from><xdr:ext cx="2700000" cy="1650000"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${i+1}" name="Photo ${i+1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="${imId}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`;
      });
      put(`xl/drawings/drawing${n}.xml`,`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${rel}">${anchors.join('')}</xdr:wsDr>`);
      put(`xl/drawings/_rels/drawing${n}.xml.rels`,relationships(imageRels));override(`xl/drawings/drawing${n}.xml`,'drawing');
    }
    put(`xl/worksheets/sheet${n}.xml`,`<worksheet xmlns="${ns}" xmlns:r="${rel}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${lastRow}"/><sheetViews><sheetView workbookViewId="0" showGridLines="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${(firstColumn>1?'<col min="1" max="1" width="2.875" customWidth="1"/>':'')+sheet.widths.map((w,i)=>`<col min="${firstColumn+i}" max="${firstColumn+i}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData><mergeCells count="${2+noteMerges.length}"><mergeCell ref="${first}${titleRow}:${last}${titleRow}"/><mergeCell ref="${first}${subtitleRow}:${last}${subtitleRow}"/>${noteMerges.join('')}</mergeCells>${links.length?`<hyperlinks>${links.join('')}</hyperlinks>`:''}<pageMargins left="0.25" right="0.25" top="0.35" bottom="0.35" header="0.15" footer="0.15"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>${drawing}${table}</worksheet>`);
    if(refs.length)put(`xl/worksheets/_rels/sheet${n}.xml.rels`,relationships(refs));
    override(`xl/worksheets/sheet${n}.xml`,'spreadsheetml.worksheet');
  });
  put('[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>${overrides.join('')}</Types>`);
  return zip(files);
}
