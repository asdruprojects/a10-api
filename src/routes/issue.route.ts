import { Router } from 'express';
import { listIssues } from '../controllers/issue.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Rate limiting: en producción se aplicaría a nivel global (Express middleware)
// o en Nginx. Para ~16 usuarios internos no se incluye en este endpoint.
router.get('/', authMiddleware, listIssues);

export default router;
