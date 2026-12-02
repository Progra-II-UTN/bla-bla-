import { listApplications, createApplication } from '../services/applicationService.js';

export async function list(request, response, next) {
  try { response.json(await listApplications(request.profile.role, request.user.uid)); }
  catch (error) { next(error); }
}

export async function create(request, response, next) {
  try { response.status(201).json(await createApplication(request.user.uid, request.body, request.profile)); }
  catch (error) { next(error); }
}
