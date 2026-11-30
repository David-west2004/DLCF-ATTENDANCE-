import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import serviceRoutes from './routes/serviceRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import teamRoutes from './routes/teamRoutes.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.use('/api/services', serviceRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/teams', teamRoutes);
app.get('/', (req, res) => {
    res.send('Fellowship Check-In API is running successfully!');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Fellowship MVC API running on port ${PORT}`);
});