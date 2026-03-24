// src/App.js (GÜNCELLENDİ)

import React, { useState, useEffect, createContext, useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom'; 
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

// Importlar
import Sidebar from './Sidebar';
import LoginScreen from './Login';
import Dashboard from './Dashboard';
import ReportManagement from './ReportManagement';
import UserManagement from './UserManagement';
import ContentManagement from './ContentManagement';
import FeedbackManagement from './FeedbackManagement';
import Announcements from './Announcements';
import UserDetail from './UserDetail'; // <-- YENİ İMPORT (Detay Sayfası)

// Auth Context (Değişiklik yok)
const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  // ... (Bu fonksiyonun içi aynı kalıyor, değişiklik yok) ...
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const adminRef = doc(db, 'admins', firebaseUser.uid);
        const adminSnap = await getDoc(adminRef); 
        if (adminSnap.exists() && adminSnap.data().isAdmin === true) {
          setUser(firebaseUser);
          setIsAdmin(true);
        } else {
          setUser(null);
          setIsAdmin(false);
          await signOut(auth);
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);
  const value = { user, isAdmin, loading };
  if (loading) {
    return <div className="loading-container">Yükleniyor...</div>;
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// PrivateRoute (Değişiklik yok)
function PrivateRoute({ children }) {
  // ... (Bu fonksiyonun içi aynı kalıyor, değişiklik yok) ...
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" />;
  }
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

// Ana Uygulama
function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginScreen />} />
        
        {/* Korumalı Rotalar */}
        <Route
          path="/"
          element={<PrivateRoute><Dashboard /></PrivateRoute>}
        />
        <Route
          path="/reports"
          element={<PrivateRoute><ReportManagement /></PrivateRoute>}
        />
        <Route
          path="/users"
          element={<PrivateRoute><UserManagement /></PrivateRoute>}
        />
        
        {/*###################################################*/}
        {/*##### YENİ EKLENDİ: Kullanıcı Detay Rotası #####*/}
        {/*###################################################*/}
        <Route
          path="/users/:userId"
          element={<PrivateRoute><UserDetail /></PrivateRoute>}
        />
        
         <Route
          path="/content"
          element={<PrivateRoute><ContentManagement /></PrivateRoute>}
        />
         <Route
          path="/feedback"
          element={<PrivateRoute><FeedbackManagement /></PrivateRoute>}
        />
        <Route
          path="/announcements"
          element={<PrivateRoute><Announcements /></PrivateRoute>}
        />
        
        <Route path="*" element={<Navigate to="/" />} />

      </Routes>
    </AuthProvider>
  );
}

export default App;