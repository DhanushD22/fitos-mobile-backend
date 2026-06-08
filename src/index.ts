import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import http from 'http';
import { Server as SocketServer } from 'socket.io';

import authRoutes      from './routes/auth.routes';
import clientRoutes    from './routes/client.routes';
import exerciseRoutes  from './routes/exercise.routes';
import workoutRoutes   from './routes/workout.routes';
import dashboardRoutes from './routes/dashboard.routes';
import dietRoutes      from './routes/diet.routes';
import uploadRoutes    from './routes/upload.routes';
import reminderRoutes  from './routes/reminder.routes';

import { errorHandler } from './middleware/errorHandler';
import { prisma } from './config/prisma';
import { sendMealReminders } from './services/reminder.service';

const app    = express();
const server = http.createServer(app);

export const io = new SocketServer(server, { cors: { origin: '*' } });
io.on('connection', (socket) => {
  socket.on('join_room',    (roomId: string) => socket.join(roomId));
  socket.on('send_message', (data: { roomId: string; message: unknown }) => {
    socket.to(data.roomId).emit('receive_message', data.message);
  });
});

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use('/api/v1/auth',      authRoutes);
app.use('/api/v1/clients',   clientRoutes);
app.use('/api/v1/exercises', exerciseRoutes);
app.use('/api/v1/workouts',  workoutRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/diet',      dietRoutes);
app.use('/api/v1/upload',    uploadRoutes);
app.use('/api/v1/reminders', reminderRoutes);

app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

// ─── Cron jobs ────────────────────────────────────────────────────────────────
// Runs meal reminder checks at :30 of hours 9, 14, 21 every day.
// Install: npm install node-cron && npm install --save-dev @types/node-cron
const scheduleCron = () => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const cron = require('node-cron');
    // "30 9,14,21 * * *" = 09:30, 14:30, 21:30 every day
    cron.schedule('30 9,14,21 * * *', async () => {
      console.log('[Cron] Running meal reminder check...');
      const result = await sendMealReminders();
      console.log(`[Cron] Reminders: ${result.sent} sent, ${result.skipped} skipped`);
    });
    console.log('⏰  Meal reminder cron scheduled (09:30, 14:30, 21:30)');
  } catch {
    console.log('⚠️  node-cron not installed — run: npm install node-cron @types/node-cron');
  }
};

const PORT = Number(process.env.PORT) || 3000;
server.listen(PORT, async () => {
  try {
    await prisma.$connect();
    console.log(`✅  Database connected`);
    console.log(`🚀  FITOS API → http://localhost:${PORT}`);
    console.log(`   /auth | /clients | /exercises | /workouts | /dashboard | /diet | /upload | /reminders`);
    scheduleCron();
  } catch (err) {
    console.error('❌  Database connection failed:', err);
    process.exit(1);
  }
});

process.on('SIGINT', async () => { await prisma.$disconnect(); process.exit(0); });
