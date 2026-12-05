import { Router } from 'express';
import { requireSession,requireProfile,allowRoles } from '../middlewares/auth.js';
import { listInventory,addInventory,editInventory } from '../models/inventoryModel.js';
import { createInventoryReport } from '../services/inventoryReport.js';
import { listManagedUsers,changeManagedUser } from '../models/administrationModel.js';
const router=Router();
router.use(requireSession,requireProfile);
const admin=allowRoles('administrator');
const handle=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(error){next(error);}};
router.get('/inventory',allowRoles('administrator','supervisor'),handle(async(req,res)=>res.json(await listInventory(req.profile.role))));
router.post('/inventory',admin,handle(async(req,res)=>res.status(201).json(await addInventory(req.body,req.user.uid))));
router.get('/inventory/report',admin,handle(async(req,res)=>{
  const bytes=await createInventoryReport(await listInventory('administrator'),{filter:req.query.status??'all',search:req.query.search??''});
  res.set({'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="inventario-apoyotec.pdf"','Cache-Control':'no-store'}).send(bytes);
}));
router.patch('/inventory/:id',admin,handle(async(req,res)=>res.json(await editInventory(req.params.id,req.body,req.user.uid))));
router.get('/users',admin,handle(async(_req,res)=>res.json(await listManagedUsers())));
router.patch('/users/:uid',admin,handle(async(req,res)=>res.json(await changeManagedUser(req.user.uid,req.params.uid,req.body))));
export default router;
