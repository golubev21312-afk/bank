import express from 'express';
import cors from 'cors';
import { initDatabase } from './config/database';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import accountRoutes from './routes/accounts';
import transactionRoutes from './routes/transactions';
import cardRoutes from './routes/cards';
import salaryRoutes from './routes/salary';
import loanRoutes from './routes/loans';
import creditCardRoutes from './routes/creditCards';
import paymentRoutes from './routes/payments';
import exchangeRoutes from './routes/exchange';
import stockRoutes from './routes/stocks';
import adminRoutes from './routes/admin';
import chatRoutes from './routes/chat';
import templateRoutes from './routes/templates';

const app = express();
const PORT = 8080;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api', transactionRoutes);
app.use('/api/cards', cardRoutes);
app.use('/api/salary', salaryRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/credit-cards', creditCardRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api', exchangeRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/templates', templateRoutes);

app.use(errorHandler);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`NeoBank API running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
