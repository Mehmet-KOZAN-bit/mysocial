// src/Sidebar.js (GÜNCELLENDİ)
import React from 'react';
import { NavLink } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from './firebase';
import { useModal } from './ModalContext'; // <-- YENİ İMPORT

function Sidebar() {
  const { showConfirmation } = useModal(); // <-- YENİ HOOK

  const handleLogout = () => {
    // if (window.confirm('Çıkış yapmak istediğinize emin misiniz?')) {
    //   signOut(auth);
    // }
    
    // YENİ YÖNTEM:
    showConfirmation({
      title: 'Çıkış Yap',
      message: 'Çıkış yapmak istediğinize emin misiniz?',
      confirmText: 'Çıkış Yap',
      onConfirm: () => signOut(auth) // Onaylarsa, çıkış yap
    });
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        Yönetim Paneli
      </div>
      <nav className="sidebar-nav">
        <NavLink to="/" end>Ana Panel</NavLink>
        <NavLink to="/reports">Rapor Yönetimi</NavLink>
        <NavLink to="/users">Kullanıcı Yönetimi</NavLink>
        <NavLink to="/content">İçerik Yönetimi</NavLink>
        <NavLink to="/feedback">Geri Bildirimler</NavLink>
        <NavLink to="/announcements">Duyuru Gönder</NavLink>
      </nav>
      <div className="sidebar-footer">
        <button onClick={handleLogout}>Çıkış Yap</button>
      </div>
    </aside>
  );
}

export default Sidebar;