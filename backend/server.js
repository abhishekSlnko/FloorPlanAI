import express from 'express';
import cors from 'cors';
import floorplanRoutes from './routes/floorplan.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());


app.use('/api', floorplanRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Floorplan API running at http://localhost:${PORT}`);
});
