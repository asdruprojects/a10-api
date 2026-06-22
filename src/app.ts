import express, { Express } from 'express';
import cors from 'cors';
import issueRoutes from './routes/issue.route';
import { errorHandlerMiddleware } from './middleware/error-handler.middleware';

const app: Express = express();

app.use(cors());
app.use(express.json());

app.get('/ping', (_req, res) => {
  res.json({ message: 'pong' });
});

app.use('/api/issues', issueRoutes);

app.use(errorHandlerMiddleware);

export default app;
