import { useEffect,useState } from 'react';
export async function getPublicPeriod(){const response=await fetch('/api/periods/current',{cache:'no-store'});if(!response.ok)throw new Error('No se pudo consultar la convocatoria. Intenta nuevamente.');return response.json();}
export function usePeriod(){
 const [data,setData]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let alive=true,version=0,timer;
 async function load(){clearTimeout(timer);const n=++version;let delay=15000;try{const value=await getPublicPeriod();if(alive&&n===version){setData(value);setError('');if(value.nextBoundary&&value.serverNow)delay=Math.max(100,Math.min(delay,value.nextBoundary-value.serverNow+100));}}catch(e){if(alive&&n===version){setError(e.message);setData(null);}}finally{if(alive&&n===version)timer=setTimeout(load,delay);}}
 load();window.addEventListener('focus',load);return()=>{alive=false;clearTimeout(timer);window.removeEventListener('focus',load);};},[]);return {data,error};
}
export * from '../models/periodPresentation.js';
