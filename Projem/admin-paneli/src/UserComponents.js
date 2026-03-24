// src/UserComponents.js (GÜNCELLENDİ)

import React, { useState } from 'react';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import { useModal } from './ModalContext'; // <-- YENİ İMPORT

// 1. Avatar verileri ve fonksiyonu (Değişiklik yok)
export const avatars = [ { id: 'av1', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Mimi&backgroundColor=b6e3f4' }, { id: 'av2', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Leo&backgroundColor=ffdfbf' }, { id: 'av3', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Loki&backgroundColor=d1d4f9' }, { id: 'av4', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Max&backgroundColor=c0aede' }, { id: 'av5', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Gizmo&backgroundColor=ffd5dc' }, { id: 'av6', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Sheba&radius=50&backgroundColor=b6e3f4' }, { id: 'av7', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Charlie&radius=50&backgroundColor=ffdfbf' }, { id: 'av8', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Zoe&radius=50&backgroundColor=d1d4f9' }, ];
export const getAvatarUri = (avatarId) => { const avatar = avatars.find(a => a.id === avatarId); return avatar ? avatar.uri : 'https://api.dicebear.com/7.x/initials/png?seed=User'; };


// 2. Ban Durum fonksiyonu (Değişiklik yok)
export const getUserBanStatus = (user) => {
  // ... (Bu fonksiyon aynı) ...
  if (!user) return { text: 'Yükleniyor...', className: 'status-active' };
  if (user.isBanned === true) {
    return { text: 'Yasaklı (Kalıcı)', className: 'status-banned' };
  }
  if (user.tempBanExpiresAt && typeof user.tempBanExpiresAt.toDate === 'function') {
    const expiryDate = user.tempBanExpiresAt.toDate();
    const now = new Date();
    if (expiryDate > now) {
      return {
        text: `Geçici (${expiryDate.toLocaleDateString('tr-TR')} ${expiryDate.toLocaleTimeString('tr-TR')})`,
        className: 'status-banned'
      };
    }
  }
  return { text: 'Aktif', className: 'status-active' };
};

// 3. Ban Modal bileşeni (GÜNCELLENDİ)
export const BanModal = ({ user, onClose, onUpdate }) => {
  const [loading, setLoading] = useState(false);
  const { showAlert } = useModal(); // <-- YENİ HOOK

  const handleBan = async (durationType) => {
    if (loading) return;
    setLoading(true);

    let updateData = {};
    let confirmMessage = "";

    const userRef = doc(db, 'users', user.id);
    const now = new Date();

    if (durationType === '1-hour') {
      const expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
      updateData = { isBanned: false, tempBanExpiresAt: Timestamp.fromDate(expiresAt) };
      confirmMessage = "Kullanıcı 1 saat süreyle yasaklandı.";
    } 
    else if (durationType === '1-day') {
      const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      updateData = { isBanned: false, tempBanExpiresAt: Timestamp.fromDate(expiresAt) };
      confirmMessage = "Kullanıcı 1 gün süreyle yasaklandı.";
    } 
    else if (durationType === 'permanent') {
      updateData = { isBanned: true, tempBanExpiresAt: null };
      confirmMessage = "Kullanıcı KALICI olarak yasaklandı.";
    } 
    else if (durationType === 'lift') {
      updateData = { isBanned: false, tempBanExpiresAt: null };
      confirmMessage = "Kullanıcının yasağı kaldırıldı.";
    }

    try {
      await updateDoc(userRef, updateData);
      // alert(confirmMessage); <-- GİTTİ
      showAlert({ title: 'Başarılı', message: confirmMessage }); // <-- GELDİ
      onUpdate(user.id, updateData); 
      onClose();
    } catch (error) {
      console.error("Yasaklama hatası:", error);
      // alert("Hata: İşlem gerçekleştirilemedi."); <-- GİTTİ
      showAlert({ title: 'Hata', message: 'İşlem gerçekleştirilemedi.' }); // <-- GELDİ
    } finally {
      setLoading(false);
    }
  };
  
  const banStatus = getUserBanStatus(user);

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* ... (Modalın JSX'i aynı, değişiklik yok) ... */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Kullanıcıyı Yasakla</h2>
          <button onClick={onClose} className="close-button">&times;</button>
        </div>
        <div className="modal-body">
          <p><strong>Kullanıcı:</strong> {user.fullName} (#{user.userTag})</p>
          <p><strong>Mevcut Durum:</strong> {banStatus.text}</p>
          <p>Bu kullanıcı için hangi eylemi uygulamak istiyorsunuz?</p>
          <div className="report-actions" style={{ justifyContent: 'center' }}>
            <button onClick={() => handleBan('1-hour')} disabled={loading}>1 Saat Yasakla</button>
            <button onClick={() => handleBan('1-day')} disabled={loading}>1 Gün Yasakla</button>
            <button className="action-ban" onClick={() => handleBan('permanent')} disabled={loading}>Kalıcı Yasakla</button>
            <button className="action-reject" onClick={() => handleBan('lift')} disabled={loading}>Yasağı Kaldır</button>
            
          </div>
        </div>
      </div>
    </div>
  );
};