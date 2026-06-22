import { Request, Response } from 'express';
import { getIssues } from '../services/issue.service';
import { IssueFilters } from '../types/issue.types';
import { sendError, sendSuccess } from '../utils/response.util';

function parseFilters(req: Request): IssueFilters {
  const filters: IssueFilters = {};

  if (typeof req.query.status === 'string' && req.query.status.trim()) {
    filters.status = req.query.status.trim().toUpperCase();
  }

  if (typeof req.query.priority === 'string' && req.query.priority.trim()) {
    filters.priority = req.query.priority.trim().toUpperCase();
  }

  if (typeof req.query.owner_id === 'string' && req.query.owner_id.trim()) {
    filters.owner_id = req.query.owner_id.trim();
  }

  if (req.query.week_number !== undefined) {
    const week = Number(req.query.week_number);
    if (!Number.isNaN(week)) {
      filters.week_number = week;
    }
  }

  return filters;
}

export async function listIssues(req: Request, res: Response): Promise<void> {
  try {
    const filters = parseFilters(req);
    const issues = await getIssues(filters);
    sendSuccess(res, 200, issues, 'Issues obtenidos correctamente');
  } catch (error) {
    console.error('Error al listar issues:', error);
    sendError(res, 500, 'No se pudieron obtener los issues');
  }
}
