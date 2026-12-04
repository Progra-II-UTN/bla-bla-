import pdfLib from 'pdf-lib';
import { createRequire } from 'node:module';
import { dirname, join, sep } from 'node:path';
const { PDFDocument, PDFTextField } = pdfLib;
import { readFileStream } from '../config/r2.js';
import { getTemplatePath } from './templateService.js';
import { norm, issue, validationError, validateApplicationFields, validateEnrollmentRows, isEnrollmentDocument } from '../validators/academicDocumentRules.js';

const require=createRequire(import.meta.url);
export const requiresAcademicValidation=type=>type==='enrollment'||type==='application';
const FIELDS=['request_date','degree_program','academic_level','academic_term','student_id','student_full_name','institutional_email'];
const result=(status,notes=[])=>({status,notes,version:1});
function invalid(code,message){throw validationError([issue('file',code,message)]);}
export async function readBuffer(key){
  const stream=await readFileStream(key);
  const chunks=[];let size=0;
  for await(const chunk of stream){size+=chunk.length;if(size>16*1024*1024)throw new Error('PDF exceeds reference size limit');chunks.push(Buffer.from(chunk));}
  return Buffer.concat(chunks);
}
// Inspect visual pixels, not just extracted text. Transparent pixels count as white.
export function hasVisibleInk(rgba){
  let faint=0;
  for(let i=0;i<rgba.length;i+=4){
    const alpha=rgba[i+3]/255;
    const darkness=(255-Math.min(rgba[i],rgba[i+1],rgba[i+2]))*alpha;
    if(darkness>=30)return true;
    if(darkness>=5&&++faint>=4)return true;
  }
  return false;
}
const serviceUnavailable=()=>Object.assign(new Error('No fue posible comprobar el documento. Inténtalo nuevamente.'),{status:503});
function pdfFailure(error){
  if(error?.status)throw error;
  if(error?.name==='PasswordException'||/encrypted|password/i.test(error?.message||''))invalid('password_pdf','Adjunta una versión del PDF sin contraseña.');
  if(['InvalidPDFException','FormatError','MissingPDFException','UnknownErrorException'].includes(error?.name))invalid('unreadable_pdf','No se pudo abrir el documento. Adjunta un PDF en buen estado.');
  throw serviceUnavailable();
}
async function pdfRows(bytes,{visual=false,extractText=true}={}){
  let getDocument,createCanvas,assetRoot;
  try{
    // Load the Node renderer before PDF.js, which also uses its canvas implementation.
    if(visual){const canvas=await import('@napi-rs/canvas');createCanvas=canvas.createCanvas||canvas.default?.createCanvas;if(!createCanvas)throw new Error('Canvas unavailable');}
    ({getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs'));
    assetRoot=dirname(require.resolve('pdfjs-dist/package.json'));
  }catch{throw serviceUnavailable();}
  const task=getDocument({data:Uint8Array.from(bytes),disableFontFace:true,isEvalSupported:false,useSystemFonts:true,stopAtErrors:true,standardFontDataUrl:join(assetRoot,'standard_fonts')+sep,cMapUrl:join(assetRoot,'cmaps')+sep,cMapPacked:true,canvasMaxAreaInBytes:32*1024*1024});
  let visible=false;
  try{
    const pdf=await task.promise;
    if(pdf.numPages>40)invalid('too_many_pages','El PDF supera el límite de 40 páginas.');
    const pages=[];
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i);
      try{
        if(visual){
          const natural=page.getViewport({scale:1});
          if(!Number.isFinite(natural.width)||!Number.isFinite(natural.height)||natural.width<=0||natural.height<=0)invalid('unreadable_pdf','No se pudo abrir el documento. Adjunta un PDF en buen estado.');
          const scale=Math.min(1.5,1600/Math.max(natural.width,natural.height));
          const viewport=page.getViewport({scale});
          const canvas=createCanvas(Math.max(1,Math.ceil(viewport.width)),Math.max(1,Math.ceil(viewport.height)));
          const ctx=canvas.getContext('2d');
          try{
            await page.render({canvasContext:ctx,viewport,background:'rgb(255,255,255)'}).promise;
            if(!visible)visible=hasVisibleInk(ctx.getImageData(0,0,canvas.width,canvas.height).data);
          }finally{canvas.width=1;canvas.height=1;}
        }
        if(!extractText)continue;
        const content=await page.getTextContent();const rows=[];
        for(const item of content.items){
          if(!item.str?.trim())continue;
          const x=(item.transform[4]-page.view[0])*612/(page.view[2]-page.view[0]);
          const y=item.transform[5];
          let row=rows.find(r=>Math.abs(r.y-y)<2.2);if(!row){row={y,parts:[]};rows.push(row);}
          row.parts.push({x,text:item.str.trim()});
        }
        rows.sort((a,b)=>b.y-a.y);
        for(const row of rows)row.parts.sort((a,b)=>a.x-b.x);
        pages.push({width:page.view[2]-page.view[0],height:page.view[3]-page.view[1],rotation:page.rotate,lines:rows,rows:rows.map(r=>r.parts)});
      }finally{page.cleanup();}
    }
    if(visual&&!visible)invalid('empty_pdf','El documento está vacío. Adjunta un PDF que contenga la información solicitada.');
    return pages;
  }catch(error){pdfFailure(error);}
  finally{await task.destroy().catch(()=>{});}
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
  const firstTokens=tokens(reference[0]);
  const anchor=firstTokens.slice(0,Math.min(12,firstTokens.length));
  if(!pages.length || (anchor.length && !containsSequence(tokens(pages[0]),anchor)))invalid('wrong_document',isGuarantor?'El archivo adjuntado no corresponde al compromiso de la persona garante.':'El archivo adjuntado no corresponde al formulario de solicitud requerido. Descarga la plantilla disponible en el portal.');
  if((!isGuarantor&&pages.length!==reference.length)||(isGuarantor&&pages.length<reference.length))invalid('template_pages','El número de páginas no corresponde a la plantilla requerida.');
  for(let i=0;i<reference.length;i++){
    const a=pages[i],b=reference[i];
    if(Math.abs(a.width-b.width)>1.5||Math.abs(a.height-b.height)>1.5||a.rotation!==b.rotation)invalid('template_geometry','Utiliza la plantilla sin modificar su tamaño u orientación.');
    if(!containsSequence(tokens(a),tokens(b)))invalid('template_content','Utiliza la plantilla disponible en el portal sin modificar su estructura.');
    for (const line of b.lines) {
      const expected=norm(line.parts.map(x=>x.text).join(' ')).split(' ').filter(Boolean);
      const matched=a.lines.some(row=>Math.abs(row.y-line.y)<3 && containsSequence(norm(row.parts.map(x=>x.text).join(' ')).split(' ').filter(Boolean),expected) && Math.abs(row.parts[0].x-line.parts[0].x)<4);
      if(!matched)invalid('template_layout','Utiliza la plantilla disponible en el portal sin modificar su estructura.');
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
  if(!Buffer.isBuffer(bytes)||!file.originalname?.toLowerCase().endsWith('.pdf'))invalid('invalid_pdf','Selecciona un archivo en formato PDF.');
  if(!bytes.length)invalid('empty_pdf','El documento está vacío. Adjunta un PDF que contenga la información solicitada.');
  if(bytes.length>8*1024*1024)throw validationError([issue('file','file_too_large','El archivo supera el tamaño máximo de 8 MB.')],413);
  if(bytes.subarray(0,5).toString()!=='%PDF-')invalid('invalid_pdf','El archivo no es un PDF válido.');
}
export async function inspectDocument(file,type,scholarshipType){
  assertPdfFile(file);const bytes=file.buffer;
  let pdf;
  try{pdf=await PDFDocument.load(bytes,{updateMetadata:false});}catch(error){
    if((pdfLib.EncryptedPDFError&&error instanceof pdfLib.EncryptedPDFError)||/encrypted|password/i.test(error?.message||''))invalid('password_pdf','Adjunta una versión del PDF sin contraseña.');
    invalid('unreadable_pdf','No se pudo abrir el documento. Adjunta un PDF en buen estado.');
  }
  if(!pdf.getPageCount())invalid('empty_pdf','El documento está vacío. Adjunta un PDF que contenga la información solicitada.');
  if(pdf.getPageCount()>40)invalid('too_many_pages','El PDF supera el límite de 40 páginas.');
  const structural=requiresAcademicValidation(type)||type==='guarantor';
  const pages=await pdfRows(bytes,{visual:true,extractText:structural});
  if(!structural)return {type};
  if(type==='enrollment'){
    if(!pages.some(p=>p.rows.length))invalid('unreadable_enrollment','Adjunta la boleta PDF original descargada de AVATAR, no una imagen escaneada.');
    if(!isEnrollmentDocument(pages))invalid('wrong_document','El archivo adjuntado no corresponde a una boleta de matrícula de AVATAR. Adjunta el documento solicitado.');
    return {type,pages};
  }
  const {fields,flattened}=await checkTemplate(pdf,pages,type,scholarshipType);
  if(type==='guarantor'||flattened)return {type,flattened};
  const values={};
  for(const name of FIELDS){const f=fields.get(name);if(!(f instanceof PDFTextField))invalid('template_fields','La plantilla no contiene todos los campos de solicitud esperados.');values[name]=f.getText()||'';}
  return {type,values};
}
// Structural checks are completed before the academic lookup in the upload flow.
export function validateInspectedDocument(inspected,context){
  const {type,pages,flattened,values}=inspected;
  if(type==='enrollment'){
    if(pages.length!==1||Math.abs(pages[0].width-612)>3||pages[0].rotation!==0)return result('manual_review',['El documento requiere revisión.']);
    const {issues,manual}=validateEnrollmentRows(pages[0].rows,context.record,context.period);
    if(issues.length)throw validationError(issues);
    return manual.length?result('manual_review',manual):result('validated');
  }
  if(type!=='application'||flattened)return result('manual_review',['Documento recibido para revisión.']);
  const issues=validateApplicationFields(values,context.record,context.period,context.today);
  if(issues.length)throw validationError(issues);
  return result('validated');
}

// Existing callers (including the final submission) still use the same contract.
export async function validateDocument(file,type,context,scholarshipType){
  return validateInspectedDocument(await inspectDocument(file,type,scholarshipType),context);
}
