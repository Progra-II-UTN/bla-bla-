import pdfLib from 'pdf-lib';
import { readFile } from 'node:fs/promises';
import { inventoryStates } from '../validators/inventoryValidator.js';
const { PDFDocument, StandardFonts, rgb } = pdfLib;
const labels={available:'Disponible',reserved:'Reservado',loaned:'En préstamo',maintenance:'En mantenimiento',out_of_service:'Fuera de servicio',all:'Todos los estados',unavailable:'No disponibles'};
const norm=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function selectInventoryReport(records,filter='all',search=''){
  if(!['all','unavailable',...inventoryStates].includes(filter)||typeof search!=='string'||search.length>200)throw Object.assign(new Error('Revisa los filtros del reporte.'),{status:400});
  const q=norm(search.trim());
  return records.filter(r=>(filter==='all'||(filter==='unavailable'?!['available','loaned'].includes(r.status):r.status===filter))&&norm(`${r.assetCode} ${r.brand} ${r.model} ${r.serialNumber}`).includes(q));
}
// The report reads the same organization logo already used by the frontend.
const logoPath=new URL('../../../frontend/src/assets/apoyotec-logo.png',import.meta.url);
export async function createInventoryReport(records,{filter='all',search='',now=new Date()}={}){
  const rows=selectInventoryReport(records,filter,search);
  const pdf=await PDFDocument.create();pdf.setTitle('Reporte de inventario - ApoyoTec');pdf.setAuthor('ApoyoTec');pdf.setCreationDate(now);
  const regular=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo=await pdf.embedPng(await readFile(logoPath));
  const ink=rgb(.145,.212,.267),muted=rgb(.36,.42,.46),orange=rgb(.72,.345,.165),line=rgb(.86,.88,.88);
  const W=595.28,H=841.89,M=42,usable=W-2*M;
  // Standard PDF fonts support Latin text. Replace unsupported characters individually.
  const printable=(v,font=regular)=>Array.from(String(v??'').replace(/\s+/g,' ').trim()).map(c=>{try{font.encodeText(c);return c;}catch{return '?';}}).join('');
  function fit(v,width,size,font=regular){let s=printable(v,font);if(font.widthOfTextAtSize(s,size)<=width)return s;while(s&&font.widthOfTextAtSize(s+'...',size)>width)s=s.slice(0,-1);return s+'...';}
  const write=(page,v,x,y,size=10,font=regular,color=ink,max=usable)=>page.drawText(fit(v,max,size,font),{x,y,size,font,color});
  const stamp=new Intl.DateTimeFormat('es-CR',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Costa_Rica'}).format(now);
  const counts=[['Total',rows.length],['Disponibles',rows.filter(r=>r.status==='available').length],['En préstamo',rows.filter(r=>r.status==='loaned').length],['No disponibles',rows.filter(r=>!['available','loaned'].includes(r.status)).length]];
  const cols=[{label:'Activo',width:76},{label:'Equipo',width:195},{label:'Sede',width:101},{label:'Estado',width:139.28}];
  const perPage=23,pages=Math.max(1,Math.ceil(rows.length/perPage));
  for(let i=0;i<pages;i++){
    const page=pdf.addPage([W,H]);const dim=logo.scaleToFit(145,52);
    page.drawImage(logo,{x:M,y:H-42-dim.height,width:dim.width,height:dim.height});
    write(page,'REPORTE DE INVENTARIO',M,H-118,20,bold);
    write(page,`Emisión: ${stamp}`,M,H-140,10,regular,muted);
    write(page,`Estado: ${labels[filter]}${search.trim()?` | Búsqueda: ${search.trim()}`:''}`,M,H-156,9,regular,muted);
    page.drawLine({start:{x:M,y:H-173},end:{x:W-M,y:H-173},thickness:1.2,color:orange});
    counts.forEach(([label,n],j)=>{const x=M+j*usable/4;write(page,label,x,H-194,9,regular,muted,usable/4-8);write(page,n,x,H-214,16,bold);});
    let y=H-248;page.drawRectangle({x:M,y:y-7,width:usable,height:24,color:rgb(.94,.95,.95)});
    let x=M;for(const col of cols){write(page,col.label,x+6,y,9,bold,ink,col.width-12);x+=col.width;}
    y-=25;
    for(const r of rows.slice(i*perPage,(i+1)*perPage)){
      const values=[r.assetCode,`${r.brand} ${r.model}`,r.campus,labels[r.status]||'Sin estado'];x=M;
      values.forEach((v,j)=>{write(page,v,x+6,y,9,regular,ink,cols[j].width-12);x+=cols[j].width;});
      page.drawLine({start:{x:M,y:y-9},end:{x:W-M,y:y-9},thickness:.5,color:line});y-=20;
    }
    if(!rows.length)write(page,'No hay equipos que coincidan con la consulta.',M+6,y,10,regular,muted);
    page.drawLine({start:{x:M,y:52},end:{x:W-M,y:52},thickness:.6,color:line});
    write(page,'ApoyoTec | Inventario de equipos',M,34,9,regular,muted);write(page,`Página ${i+1} de ${pages}`,W-M-90,34,9,regular,muted,90);
  }
  return Buffer.from(await pdf.save());
}
