import { Response, NextFunction } from 'express';
import * as ClientService from '../services/client.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

export const addClient = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password, phone, gender, dateOfBirth, height, fitnessGoal, notes } = req.body;
    if (!name || !email || !password) { sendError(res, 'Name, email and password are required'); return; }
    if (password.length < 6) { sendError(res, 'Password must be at least 6 characters'); return; }
    const client = await ClientService.addClient({
      trainerId: req.user!.profileId, name, email, password,
      phone, gender, dateOfBirth, height, fitnessGoal, notes,
    });
    sendSuccess(res, 'Client added successfully', client, 201);
  } catch (err) { next(err); }
};

export const listClients = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const status = (req.query.status as string) || 'active'; // 'active' | 'archived' | 'all'
    const clients = await ClientService.listClients(req.user!.profileId, status);
    sendSuccess(res, 'Clients fetched', clients);
  } catch (err) { next(err); }
};

export const getClient = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const client = await ClientService.getClient(req.params.clientId, req.user!.profileId);
    sendSuccess(res, 'Client fetched', client);
  } catch (err) { next(err); }
};

export const updateClient = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const updated = await ClientService.updateClient(req.params.clientId, req.user!.profileId, req.body);
    sendSuccess(res, 'Client updated', updated);
  } catch (err) { next(err); }
};

export const removeClient = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ClientService.removeClient(req.params.clientId, req.user!.profileId);
    sendSuccess(res, 'Client archived');
  } catch (err) { next(err); }
};

// ─── Progress logs (trainer) ──────────────────────────────────────────────────

export const getProgressLogs = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = Number(req.query.limit) || 52;
    const logs = await ClientService.getProgressLogs(req.params.clientId, req.user!.profileId, limit);
    sendSuccess(res, 'Progress logs fetched', logs);
  } catch (err) { next(err); }
};

export const addProgressLog = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const log = await ClientService.addProgressLog(req.params.clientId, req.user!.profileId, req.body);
    sendSuccess(res, 'Progress log added', log, 201);
  } catch (err) { next(err); }
};

export const updateProgressLog = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const log = await ClientService.updateProgressLog(req.params.logId, req.user!.profileId, req.body);
    sendSuccess(res, 'Progress log updated', log);
  } catch (err) { next(err); }
};

export const deleteProgressLog = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ClientService.deleteProgressLog(req.params.logId, req.user!.profileId);
    sendSuccess(res, 'Progress log deleted');
  } catch (err) { next(err); }
};

// ─── Progress logs (client self) ─────────────────────────────────────────────

export const addMyProgressLog = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const log = await ClientService.addMyProgressLog(req.user!.profileId, req.body);
    sendSuccess(res, 'Progress log added', log, 201);
  } catch (err) { next(err); }
};

export const getMyProgressLogs = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = Number(req.query.limit) || 52;
    const logs = await ClientService.getMyProgressLogs(req.user!.profileId, limit);
    sendSuccess(res, 'Progress logs fetched', logs);
  } catch (err) { next(err); }
};
