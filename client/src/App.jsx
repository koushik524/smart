import React, { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Admin from './pages/Admin';
import Profile from './pages/Profile';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AIChatbot from './components/AIChatbot';
import Navbar from './components/Navbar';
import './index.css';

function App() {
  const [activeService, setActiveService] = useState('cab');
  return (
    <BrowserRouter>
      <Navbar activeService={activeService} onServiceChange={setActiveService} />
      <Routes>
        <Route path="/" element={<Home activeService={activeService} setActiveService={setActiveService} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Routes>
      <AIChatbot />
    </BrowserRouter>
  );
}

export default App;
