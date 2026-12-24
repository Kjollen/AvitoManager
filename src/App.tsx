import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { pb } from './lib/pocketbase';
import Navbar from './components/Navbar';
import LoginModal from './components/LoginModal';
import HomePage from './pages/HomePage';
import ListingPage from './pages/ListingPage';
import CreatePage from './pages/CreatePage';
import ExportPage from './pages/ExportPage';
import StatsPage from './pages/StatsPage';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(pb.authStore.isValid);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    // Слушаем изменения auth
    const unsubscribe = pb.authStore.onChange(() => {
      setIsAuthenticated(pb.authStore.isValid);
    });
    return unsubscribe;
  }, []);

  const handleLogout = () => {
    pb.authStore.clear();
    setIsAuthenticated(false);
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar
          isAuthenticated={isAuthenticated}
          onLoginClick={() => setShowLogin(true)}
          onLogout={handleLogout}
        />

        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                isAuthenticated={isAuthenticated}
                onLoginClick={() => setShowLogin(true)}
              />
            }
          />
          <Route
            path="/listing/:id"
            element={<ListingPage isAuthenticated={isAuthenticated} />}
          />
          <Route
            path="/create"
            element={<CreatePage isAuthenticated={isAuthenticated} />}
          />
          <Route
            path="/export"
            element={<ExportPage isAuthenticated={isAuthenticated} />}
          />
          <Route path="/stats" element={<StatsPage isAuthenticated={isAuthenticated} />}
          />
        </Routes>

        <LoginModal
          isOpen={showLogin}
          onClose={() => setShowLogin(false)}
          onSuccess={() => setIsAuthenticated(true)}
        />
      </div>
    </BrowserRouter>
  );
}

export default App;
