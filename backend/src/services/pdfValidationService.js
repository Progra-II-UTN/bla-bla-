import pdfLib from 'pdf-lib';
const { PDFDocument, PDFTextField } = pdfLib;
import { readFileStream } from '../config/r2.js';
import { getTemplatePath } from './templateService.js';
import { norm, issue, validationError, validateApplicationFields, validateEnrollmentRows } from '../validators/academicDocumentRules.js';

const FIELDS=['request_date','degree_program','academic_level','academic_term','student_id','student_full_name','institutional_email'];
const result=(status,notes=[])=>({status,notes,version:1});
function invalid(code,message){throw validationError([issue('file',code,message)]);}
export async function readBuffer(key){
  const stream=await readFileStream(key);
  const chunks=[];let size=0;
  for await(const chunk of stream){size+=chunk.length;if(size>16*1024*1024)throw new Error('PDF exceeds reference size limit');chunks.push(Buffer.from(chunk));}
  return Buffer.concat(chunks);
}
async function pdfRows(bytes){
  const { getDocument }=await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task=getDocument({data:Uint8Array.from(bytes),disableFontFace:true,isEvalSupported:false,useSystemFonts:true,stopAtErrors:true});
  try{
    const pdf=await task.promise;
    if(pdf.numPages>40)invalid('too_many_pages','El PDF supera el límite de 40 páginas.');
    const pages=[];
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i);const content=await page.getTextContent();
      const rows=[];
      for(const item of content.items){
        if(!item.str?.trim())continue;
        const x=(item.transform[4]-page.view[0])*612/(page.view[2]-page.view[0]);
        const y=item.transform[5];
        let row=rows.find(r=>Math.abs(r.y-y)<2.2);if(!row){row={y,parts:[]};rows.push(row);}
        row.parts.push({x,text:item.str.trim()});
      }
      rows.sort((a,b)=>b.y-a.y);
      for (const row of rows) row.parts.sort((a,b)=>a.x-b.x);
      pages.push({width:page.view[2]-page.view[0],height:page.view[3]-page.view[1],rotation:page.rotate,lines:rows,rows:rows.map(r=>r.parts)});
    }
    return pages;
  }finally{await task.destroy();}
}
const tokens = page => norm(page.rows.flat().map(x=>x.text).join(' ')).split(' ').filter(Boolean);
function containsSequence(actual,expected){let i=0;for(const token of actual)if(token===expected[i])i++;return i===expected.length;}
function fieldMap(pdf){
  return new Map(pdf.getForm().getFields().map(f=>[f.getName(),f]));
}
function widgetRects(f){return f.acroField.getWidgets().map(w=>{const r=w.getRectangle();return [r.x,r.y,r.width,r.height];}).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);}
function sameWidgets(a,b){if(a.constructor.name!==b.constructor.name)return false;const x=widgetRects(a),y=widgetRects(b);return x.length===y.length&&x.every((r,i)=>r.every((v,j)=>Math.abs(v-y[i][j])<1.5));}
async function checkTemplate(pdf,pages,type,scholarshipType){
  const name=type==='application'?(scholarshipType==='scholarship'?'scholarship':'non-scholarship'):'guarantor';
  let original, reference;
  try{const bytes=await readBuffer(getTemplatePath(name));original=await PDFDocument.load(bytes,{updateMetadata:false});reference=await pdfRows(bytes);}catch{throw Object.assign(new Error('No pudimos consultar la plantilla original. Intenta nuevamente más tarde.'),{status:503});}
  const isGuarantor=type==='guarantor';
  if((!isGuarantor&&pages.length!==reference.length)||(isGuarantor&&pages.length<reference.length))invalid('template_pages','El número de páginas no corresponde a la plantilla requerida.');
  for(let i=0;i<reference.length;i++){
    const a=pages[i],b=reference[i];
    if(Math.abs(a.width-b.width)>1.5||Math.abs(a.height-b.height)>1.5||a.rotation!==b.rotation)invalid('template_geometry','El tamaño u orientación de la plantilla fue modificado.');
    if(!containsSequence(tokens(a),tokens(b)))invalid('template_content','Los textos o apartados fijos no coinciden con la plantilla original. Descarga y completa la plantilla vigente.');
    for (const line of b.lines) {
      const expected=norm(line.parts.map(x=>x.text).join(' ')).split(' ').filter(Boolean);
      const matched=a.lines.some(row=>Math.abs(row.y-line.y)<3 && containsSequence(norm(row.parts.map(x=>x.text).join(' ')).split(' ').filter(Boolean),expected) && Math.abs(row.parts[0].x-line.parts[0].x)<4);
      if(!matched)invalid('template_layout','La ubicación de los apartados fijos no coincide con la plantilla original.');
    }
  }
  const originalFields=fieldMap(original),fields=fieldMap(pdf);
  if(!fields.size&&originalFields.size)return {fields,flattened:true};
  for(const [name,f] of originalFields){if(!fields.has(name)||!sameWidgets(fields.get(name),f))invalid('template_fields','La estructura de campos de la plantilla no coincide con la original.');}
  if(!isGuarantor&&[...fields.keys()].some(name=>!originalFields.has(name)&&fields.get(name).constructor.name!=='PDFSignature'))invalid('template_fields','La plantilla contiene campos adicionales no reconocidos.');
  return {fields,flattened:false};
}
export function assertPdfFile(file){
  const bytes=file?.buffer;
  if(!Buffer.isBuffer(bytes)||!file.originalname?.toLowerCase().endsWith('.pdf')||bytes.subarray(0,5).toString()!=='%PDF-')invalid('invalid_pdf','Selecciona un archivo PDF válido. No se aceptan imágenes, Word ni otros formatos.');
}
export async function validateDocument(file,type,context,scholarshipType){
  assertPdfFile(file);const bytes=file.buffer;
  let pdf,pages;
  try{pdf=await PDFDocument.load(bytes,{updateMetadata:false});}catch(e){invalid('unreadable_pdf','No se pudo abrir el PDF. Comprueba que no esté dañado ni protegido con contraseña.');}
  if(pdf.getPageCount()>40)invalid('too_many_pages','El PDF supera el límite de 40 páginas.');
  if(!['enrollment','application','guarantor'].includes(type))return result('manual_review',['Documento recibido para revisión del supervisor.']);
  try{pages=await pdfRows(bytes);}catch(e){if(e.status)throw e;invalid('unreadable_pdf','No se pudo extraer el contenido del PDF. Adjunta una versión legible y sin contraseña.');}
  if(type==='enrollment'){
    if(!pages.some(p=>p.rows.length))invalid('unreadable_enrollment','Adjunta la boleta PDF original descargada de AVATAR, no una imagen escaneada.');
    if(!pages.some(p=>norm(p.rows.flat().map(x=>x.text).join(' ')).includes('BOLETA OFICIAL DE MATRICULA')))invalid('wrong_document','Adjunta la boleta oficial de matrícula de AVATAR.');
    if(pages.length!==1||Math.abs(pages[0].width-612)>3||pages[0].rotation!==0)return result('manual_review',['El diseño de la boleta requiere comprobación del supervisor.']);
    const {issues,manual}=validateEnrollmentRows(pages[0].rows,context.record,context.period);
    if(issues.length)throw validationError(issues);
    return manual.length?result('manual_review',manual):result('validated');
  }
  const {fields,flattened}=await checkTemplate(pdf,pages,type,scholarshipType);
  if(type==='guarantor')return result('manual_review',['La información y las firmas de la persona garante serán revisadas por el supervisor.']);
  if(flattened)return result('manual_review',['La plantilla conserva sus textos, pero sus campos no son editables. El supervisor debe verificar su contenido.']);
  const values={};
  for(const name of FIELDS){const f=fields.get(name);if(!(f instanceof PDFTextField))invalid('template_fields','La plantilla no contiene todos los campos de solicitud esperados.');values[name]=f.getText()||'';}
  const issues=validateApplicationFields(values,context.record,context.period,context.today);
  if(issues.length)throw validationError(issues);
  return result('validated');
}
