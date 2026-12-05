import { auth,db,serverTimestamp } from '../config/firebase.js';
export const roles=['student','administrator','supervisor','technician','delivery'];
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const users=db.collection('users');
export async function listManagedUsers(){
  const profiles=await users.get();const authUsers=new Map();
  for(let i=0;i<profiles.docs.length;i+=100){const response=await auth.getUsers(profiles.docs.slice(i,i+100).map(d=>({uid:d.id})));for(const a of response.users)authUsers.set(a.uid,a);}
  return profiles.docs.map(doc=>{const p=doc.data(),a=authUsers.get(doc.id);return {uid:doc.id,name:p.name||a?.displayName||'Sin nombre',email:a?.email||'',emailVerified:a?.emailVerified===true,authExists:Boolean(a),authDisabled:a?.disabled===true,role:p.role,active:p.active===true,studentNumber:p.role==='student'?p.studentNumber||'':''};}).sort((a,b)=>a.name.localeCompare(b.name,'es'));
}
export async function changeManagedUser(actorUid,uid,input){
  if(typeof uid!=='string'||!uid||uid.length>128||uid.includes('/'))throw fail('Usuario no encontrado.',404);
  if(actorUid===uid)throw fail('No puedes modificar tu propio rol o acceso.',409);
  if(!roles.includes(input?.role)||typeof input?.active!=='boolean')throw fail('Selecciona un rol y estado válidos.');
  let account;try{account=await auth.getUser(uid);}catch(e){if(e.code==='auth/user-not-found')throw fail('La cuenta de acceso ya no existe.',404);throw e;}
  if(input.active&&(account.disabled||!account.emailVerified))throw fail('La cuenta debe estar habilitada y tener el correo verificado.',409);
  return db.runTransaction(async tx=>{
    const actor=await tx.get(users.doc(actorUid));const ref=users.doc(uid);const target=await tx.get(ref);
    if(!actor.exists||actor.data().role!=='administrator'||actor.data().active!==true)throw fail('No tienes permiso para realizar esta operación.',403);
    if(!target.exists)throw fail('Usuario no encontrado.',404);
    const previous=target.data();
    if(previous.role===input.role&&Boolean(previous.active)===input.active)return {uid};
    if(previous.role==='student'&&(input.role!=='student'||!input.active)){
      const apps=await tx.get(db.collection('applications').where('userId','==',uid));
      if(apps.docs.some(d=>!['rejected','returned','cancelled','closed','completed','finalized'].includes(d.data().status)))throw fail('El estudiante tiene una solicitud o préstamo en curso. Resuelve el trámite antes de cambiar su rol o acceso.',409);
    }
    tx.update(ref,{role:input.role,active:input.active,updatedAt:serverTimestamp(),updatedBy:actorUid});
    tx.create(db.collection('administrationHistory').doc(),{action:'user_access_updated',targetUid:uid,actorUid,previousRole:previous.role||null,previousActive:previous.active===true,role:input.role,active:input.active,createdAt:serverTimestamp()});return {uid};
  });
}
