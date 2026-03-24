// src/UserDetail.js (GÜNCELLENDİ)

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from './firebase';
import { 
  getAvatarUri, 
  getUserBanStatus, 
  BanModal 
} from './UserComponents.js';
import { useModal } from './ModalContext'; // <-- Zaten importlu

function UserDetail() {
  const { userId } = useParams(); 
  const navigate = useNavigate();
  const { showConfirmation, showAlert } = useModal(); // <-- showAlert'ı AL

  const [profileUser, setProfileUser] = useState(null);
  const [quotes, setQuotes] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editingFullName, setEditingFullName] = useState('');
  const [editingBio, setEditingBio] = useState('');
  
  const [isBanModalOpen, setBanModalOpen] = useState(false);

  // Kullanıcıyı ve içeriklerini çek
  useEffect(() => {
    // ... (Bu useEffect aynı) ...
    setLoading(true);
    const fetchUserData = async () => {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        showAlert({ title: 'Hata', message: 'Kullanıcı bulunamadı.'});
        navigate("/users");
        return;
      }
      const userData = userSnap.data();
      setProfileUser(userData);
      setEditingFullName(userData.fullName);
      setEditingBio(userData.bio || '');

      const quotesQuery = query(collection(db, 'quotes'), where('authorId', '==', userId), orderBy('createdAt', 'desc'), limit(10));
      const quotesSnap = await getDocs(quotesQuery);
      setQuotes(quotesSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      
      const commentsQuery = query(collection(db, 'allComments'), where('authorId', '==', userId), orderBy('createdAt', 'desc'), limit(10));
      const commentsSnap = await getDocs(commentsQuery);
      setComments(commentsSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      setLoading(false);
    };
    fetchUserData();
  }, [userId, navigate, showAlert]); // <-- showAlert'ı bağımlılığa ekle

  // Profil düzenlemeyi kaydet
  const handleSaveChanges = async () => {
    setLoading(true);
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        fullName: editingFullName,
        bio: editingBio
      });
      setProfileUser(prev => ({ ...prev, fullName: editingFullName, bio: editingBio }));
      setIsEditing(false);
      showAlert({ title: 'Başarılı', message: 'Profil güncellendi.'});
    } catch (error) {
      console.error("Profil güncelleme hatası:", error);
      showAlert({ title: 'Hata', message: 'Profil güncellenemedi.'});
    }
    setLoading(false);
  };
  
  // İçerik silme (Söz veya Yorum)
  const handleDeleteContent = async (type, contentId) => {
    const collectionName = type === 'quote' ? 'quotes' : 'allComments';
    const contentName = type === 'quote' ? 'Söz' : 'Yorum';

    showConfirmation({
      title: `${contentName} Sil`,
      message: `Bu kullanıcının ${contentName.toLowerCase()} (ID: ${contentId}) silinecek. Emin misiniz?`,
      confirmText: 'Sil',
      onConfirm: async () => {
        try {
          const contentRef = doc(db, collectionName, contentId);
          await deleteDoc(contentRef);
          
          if (type === 'quote') {
            setQuotes(quotes.filter(q => q.id !== contentId));
          } else {
            setComments(comments.filter(c => c.id !== contentId));
          }
          showAlert({ title: 'Başarılı', message: `${contentName} başarıyla silindi.`});
        } catch (error) {
          console.error("İçerik silme hatası:", error);
          showAlert({ title: 'Hata', message: 'İçerik silinemedi.'});
        }
      }
    });
  };

  // BanModal'dan sonra lokal state'i güncelle
  const handleLocalUpdate = (userId, updatedData) => {
    setProfileUser(prev => ({ ...prev, ...updatedData }));
  };

  if (loading || !profileUser) {
    return <div className="loading-container">Kullanıcı verileri yükleniyor...</div>;
  }

  const { text: banStatusText, className: banStatusClass } = getUserBanStatus(profileUser);

  return (
    <div>
      <div className="page-header">
        <h2>Kullanıcı Detayı: {profileUser.fullName}</h2>
        <button onClick={() => navigate('/users')}>&larr; Geri Dön</button>
      </div>

      <div className="report-list">
        {/* BÖLÜM 1: PROFİL BİLGİLERİ (Değişiklik yok) */}
        <div className="report-item">
          {/* ... (içerik aynı) ... */}
          <div className="report-header">
            <h3>Profil Bilgileri</h3>
            <div>
              <button className="action-button secondary" onClick={() => setIsEditing(prev => !prev)} style={{marginRight: '10px'}}>
                {isEditing ? 'İptal' : 'Düzenle'}
              </button>
              <button className="action-button action-ban" onClick={() => setBanModalOpen(true)}>
                Yasakla
              </button>
            </div>
          </div>
          <div className="report-meta" style={{display: 'flex', gap: '2rem'}}>
            <img src={getAvatarUri(profileUser.avatarId)} alt="avatar" className="avatar" style={{width: '80px', height: '80px'}}/>
            <div style={{flex: 1}}>
              <p><span>Ad Soyad:</span> {isEditing ? 
                <input type="text" value={editingFullName} onChange={(e) => setEditingFullName(e.target.value)} style={{width: '90%', fontSize: '1rem', padding: '5px'}}/> 
                : profileUser.fullName}
              </p>
              <p><span>Email:</span> {profileUser.email}</p>
              <p><span>User Tag:</span> #{profileUser.userTag}</p>
              <p><span>Kullanıcı ID (UID):</span> {userId}</p>
              <p><span>Durum:</span> <span className={banStatusClass}>{banStatusText}</span></p>
            </div>
          </div>
          <label>Bio:</label>
          {isEditing ? (
            <textarea value={editingBio} onChange={(e) => setEditingBio(e.target.value)} 
              style={{ width: '95%', minHeight: '80px', padding: '0.75rem', borderRadius: '4px',
                border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)',
                color: 'var(--text-primary)', fontFamily: 'inherit', fontSize: '1rem' }}
            />
          ) : (
            <div className="report-content" style={{marginTop: '10px'}}>
              <p>{profileUser.bio || '(Boş)'}</p>
            </div>
          )}
          {isEditing && (
            <div className="report-actions">
              <button className="action-button primary" onClick={handleSaveChanges} disabled={loading}>
                {loading ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
              </button>
            </div>
          )}
        </div>

        {/* BÖLÜM 2: SON SÖZLERİ (Değişiklik yok) */}
        <div className="report-item">
          <h3>Son Paylaştığı Sözler (En fazla 10)</h3>
          <table className="user-table" style={{marginTop: '1rem'}}>
            {/* ... (içerik aynı) ... */}
            <thead><tr><th>Metin</th><th>Kategori</th><th>Beğeni</th><th>Eylemler</th></tr></thead>
            <tbody>
              {quotes.length === 0 ? (
                <tr><td colSpan="4" style={{textAlign: 'center'}}>Söz bulunamadı.</td></tr>
              ) : (
                quotes.map(q => (
                  <tr key={q.id}>
                    <td style={{maxWidth: '300px', whiteSpace: 'pre-wrap'}}>"{q.text}"</td>
                    <td>{q.category}</td>
                    <td>{q.likeCount || 0}</td>
                    <td><button className="action-button action-approve" onClick={() => handleDeleteContent('quote', q.id)}>Sil</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* BÖLÜM 3: SON YORUMLARI (Değişiklik yok) */}
        <div className="report-item">
          <h3>Son Yaptığı Yorumlar (En fazla 10)</h3>
          <table className="user-table" style={{marginTop: '1rem'}}>
            {/* ... (içerik aynı) ... */}
            <thead><tr><th>Yorum</th><th>Söz ID</th><th>Eylemler</th></tr></thead>
            <tbody>
              {comments.length === 0 ? (
                <tr><td colSpan="3" style={{textAlign: 'center'}}>Yorum bulunamadı.</td></tr>
              ) : (
                comments.map(c => (
                  <tr key={c.id}>
                    <td style={{maxWidth: '300px', whiteSpace: 'pre-wrap'}}>"{c.text}"</td>
                    <td>{c.quoteId}</td>
                    <td><button className="action-button action-approve" onClick={() => handleDeleteContent('comment', c.id)}>Sil</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Yasaklama Modalı (Değişiklik yok) */}
      {isBanModalOpen && (
        <BanModal 
          user={{id: userId, ...profileUser}} 
          onClose={() => setBanModalOpen(false)} 
          onUpdate={handleLocalUpdate} 
        />
      )}
    </div>
  );
}

export default UserDetail;