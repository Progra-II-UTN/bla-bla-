import express from 'express';
import cors from 'cors';
import userRoutes from './routes/userRoutes.js';
import academicRoutes from './routes/academicRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import templateRoutes from './routes/templateRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import supportRoutes from './routes/supportRoutes.js';

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => response.json({ service: 'ApoyoTec', status: 'ok' }));
app.use('/api/users', userRoutes);
app.use('/api/academic', academicRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/support', supportRoutes);
app.use((_request, response) => response.status(404).json({ message: 'Route not found.' }));
app.use((error, _request, response, _next) => {
  if (error.code === 'LIMIT_FILE_SIZE') return response.status(413).json({ message: 'El archivo supera el tamaño permitido.' });
  if (error.status && error.status < 500) return response.status(error.status).json({ message: error.message });
  console.error(error);
  response.status(500).json({ message: 'The operation could not be completed.' });
});

export default app;
