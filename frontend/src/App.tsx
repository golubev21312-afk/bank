import { Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import Dashboard from './pages/Dashboard/Dashboard';
import Accounts from './pages/Accounts/Accounts';
import Transactions from './pages/Transactions/Transactions';
import Transfer from './pages/Transfer/Transfer';
import Cards from './pages/Cards/Cards';
import Profile from './pages/Profile/Profile';
import Payments from './pages/Payments/Payments';
import Loans from './pages/Loans/Loans';
import CreditCards from './pages/CreditCards/CreditCards';
import Exchange from './pages/Exchange/Exchange';
import Stocks from './pages/Stocks/Stocks';
import Admin from './pages/Admin/Admin';
import AdminSetup from './pages/Admin/AdminSetup';
import Chat from './pages/Chat/Chat';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/accounts"
        element={
          <PrivateRoute>
            <Accounts />
          </PrivateRoute>
        }
      />
      <Route
        path="/transactions"
        element={
          <PrivateRoute>
            <Transactions />
          </PrivateRoute>
        }
      />
      <Route
        path="/transfer"
        element={
          <PrivateRoute>
            <Transfer />
          </PrivateRoute>
        }
      />
      <Route
        path="/cards"
        element={
          <PrivateRoute>
            <Cards />
          </PrivateRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        }
      />
      <Route
        path="/payments"
        element={
          <PrivateRoute>
            <Payments />
          </PrivateRoute>
        }
      />
      <Route
        path="/loans"
        element={
          <PrivateRoute>
            <Loans />
          </PrivateRoute>
        }
      />
      <Route
        path="/credit-cards"
        element={
          <PrivateRoute>
            <CreditCards />
          </PrivateRoute>
        }
      />
      <Route
        path="/exchange"
        element={
          <PrivateRoute>
            <Exchange />
          </PrivateRoute>
        }
      />
      <Route
        path="/stocks"
        element={
          <PrivateRoute>
            <Stocks />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <PrivateRoute>
            <Admin />
          </PrivateRoute>
        }
      />
      <Route
        path="/chat"
        element={
          <PrivateRoute>
            <Chat />
          </PrivateRoute>
        }
      />
      <Route
        path="/admin-setup"
        element={
          <PrivateRoute>
            <AdminSetup />
          </PrivateRoute>
        }
      />
      <Route path="/" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
}

export default App;
