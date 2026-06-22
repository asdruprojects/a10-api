import { Response } from 'express';

export function sendSuccess<T>(
  res: Response,
  status: number,
  data: T,
  message = 'Operación exitosa'
) {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
}

export function sendError(
  res: Response,
  status: number,
  message: string
) {
  return res.status(status).json({
    success: false,
    message,
  });
}
