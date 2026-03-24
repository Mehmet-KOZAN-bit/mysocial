// src/UserManagement.js (GÜNCELLENDİ - Çok daha temiz)
import React, { useState, useEffect } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { Link } from 'react-router-dom'; // <-- YENİ İMPORT (Link için)

// Adım 1'de oluşturduğumuz dosyadan import ediyoruz
import { 
  getAvatarUri, 
  getUserBanStatus, 
  BanModal 
} from './UserComponents.js';

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastVisible, setLastVisible] = useState(null); 
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal state'leri
  // const [isDetailModalOpen, setDetailModalOpen] = useState(false); // <-- KALDIRILDI
  const [isBanModalOpen, setBanModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  // const [editingFullName, setEditingFullName] = useState(''); // <-- KALDIRILDI
  // const [modalLoading, setModalLoading] = useState(false); // <-- KALDIRILDI

  const USERS_PER_PAGE = 10;

  // fetchUsers (Arama mantığı - Değişiklik yok)
  const fetchUsers = async (next = false) => {
    setLoading(true);
    try {
      const usersCol = collection(db, 'users');
      let usersData = [];
      if (searchTerm.trim() !== '') {
        const term = searchTerm.trim();
        const endTerm = term + '\uf8ff'; 
        const qName = query( usersCol, orderBy('fullName'), where('fullName', '>=', term), where('fullName', '<=', endTerm), limit(20) );
        const qEmail = query( usersCol, orderBy('email'), where('email', '>=', term), where('email', '<=', endTerm), limit(20) );
        const [nameSnap, emailSnap] = await Promise.all([ getDocs(qName), getDocs(qEmail) ]);
        const usersMap = new Map();
        nameSnap.docs.forEach(d => usersMap.set(d.id, { id: d.id, ...d.data() }));
        emailSnap.docs.forEach(d => usersMap.set(d.id, { id: d.id, ...d.data() }));
        usersData = Array.from(usersMap.values());
        setLastVisible(null); 
      } else {
        let q = query( usersCol, orderBy('fullName'), limit(USERS_PER_PAGE) );
        if (next && lastVisible) {
          q = query(q, startAfter(lastVisible));
        }
        const docSnap = await getDocs(q);
        usersData = docSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setLastVisible(docSnap.docs[docSnap.docs.length - 1]);
      }
      setUsers(usersData);
    } catch (error) {
      console.error("Kullanıcılar alınamadı:", error);
      if (error.code === 'failed-precondition') {
        alert("HATA: Firestore dizini eksik.\n\nBu aramayı yapabilmek için (fullName ve email) yeni dizinler oluşturmanız gerekiyor. Lütfen tarayıcı konsolundaki linklere tıklayarak bu dizinleri oluşturun.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(false); }, []); 
  const handleSearch = (e) => { e.preventDefault(); setLastVisible(null); fetchUsers(false); };
  const clearSearch = () => { setSearchTerm(''); setLastVisible(null); };
  useEffect(() => { if (searchTerm === '') { fetchUsers(false); } }, [searchTerm]);

  // Ana tabloyu lokal olarak güncelleme
  const handleLocalUpdate = (userId, updatedData) => {
    setUsers(users.map(u => 
      u.id === userId ? { ...u, ...updatedData } : u
    ));
  };
  
  // Ban modalı açma/kapama
  const openBanModal = (user) => {
    setSelectedUser(user);
    setBanModalOpen(true);
  };
  const closeModals = () => {
    setBanModalOpen(false); 
    setSelectedUser(null);
  };
  
  // handleSaveChanges ve Detay Modalı ile ilgili her şey KALDIRILDI

  return (
    <div>
      <div className="page-header">
        <h2>Kullanıcı Yönetimi</h2>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px' }}>
          <input
            type="text"
            placeholder="Ad veya E-posta ile ara..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
         <button type="submit" className="search-button">
            Ara
          </button>
          {searchTerm && <button type="button" onClick={clearSearch} className="secondary">Temizle</button>}
        </form>
      </div>

      <table className="user-table">
        <thead>
          <tr>
            <th>Avatar</th>
            <th>İsim</th>
            <th>Email</th>
            <th>User Tag</th>
            <th>Durum</th>
            <th>Eylemler</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="6" style={{ textAlign: 'center' }}>Yükleniyor...</td></tr>
          ) : users.length === 0 ? (
            <tr><td colSpan="6" style={{ textAlign: 'center' }}>Kullanıcı bulunamadı.</td></tr>
          ) : (
            users.map(user => {
              const { text, className } = getUserBanStatus(user);
              return (
                <tr key={user.id}>
                  <td>
                    <img src={getAvatarUri(user.avatarId)} alt="avatar" className="avatar" />
                  </td>
                  <td>
                    {/*###################################################*/}
                    {/*##### GÜNCELLENDİ: Artık <a> değil <Link> #####*/}
                    {/*###################################################*/}
                    <Link to={`/users/${user.id}`}>
                      {user.fullName}
                    </Link>
                  </td>
                  <td>{user.email}</td>
                  <td>#{user.userTag}</td>
                  <td>
                    <span className={className}>{text}</span>
                  </td>
                  <td>
                    <button
                      className="action-button"
                      onClick={() => openBanModal(user)}
                    >
                      Yönet
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <div className="pagination-controls">
        <button 
          onClick={() => fetchUsers(true)} 
          disabled={!lastVisible || loading || searchTerm.trim() !== ''}
        >
          Sonraki
        </button>
      </div>
      
      {/* Detay Modalı buradan kaldırıldı */}

      {/* Yasaklama Modalı (Değişiklik yok) */}
      {isBanModalOpen && selectedUser && (
        <BanModal 
          user={selectedUser} 
          onClose={closeModals} 
          onUpdate={handleLocalUpdate} 
        />
      )}
      
    </div>
  );
}

export default UserManagement;