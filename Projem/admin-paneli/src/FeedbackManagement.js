// src/FeedbackManagement.js (GÜNCELLENDİ)
import React, { useState, useEffect } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  orderBy,
  deleteDoc
} from 'firebase/firestore';
import { db } from './firebase';
import { useModal } from './ModalContext'; // <-- YENİ İMPORT

function FeedbackManagement() {
  const [activeTab, setActiveTab] = useState('pending');
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showConfirmation } = useModal(); // <-- YENİ HOOK

  useEffect(() => {
    setLoading(true);
    const q = query(
      collection(db, 'feedback'),
      where('status', '==', activeTab),
      orderBy('createdAt', 'desc') 
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const feedbackData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt ? doc.data().createdAt.toDate() : new Date()
      }));
      setFeedback(feedbackData);
      setLoading(false);
    }, (error) => {
      console.error("Firestore sorgu hatası (Dizin eksik olabilir):", error);
      if (error.code === 'failed-precondition') {
        alert("HATA: Firestore dizini eksik...");
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [activeTab]);

  // Geri bildirimi "Arşivle" olarak işaretle
  const handleArchive = async (feedbackId) => {
    // YENİ YÖNTEM:
    showConfirmation({
      title: 'Geri Bildirimi Arşivle',
      message: 'Bu geri bildirimi "Arşivle" olarak işaretlemek istediğinizden emin misiniz?',
      confirmText: 'Arşivle',
      onConfirm: async () => {
        try {
          const feedbackRef = doc(db, 'feedback', feedbackId);
          await updateDoc(feedbackRef, {
            status: 'archived',
            handledAt: new Date(),
          });
          alert('Geri bildirim arşivlendi.');
        } catch (error) {
          console.error('Geri bildirim arşivleme hatası:', error);
          alert('Hata: Geri bildirim arşivlenemedi.');
        }
      }
    });
  };
  
  // Geri bildirimi "Bekliyor" olarak işaretle
  const handleUnarchive = async (feedbackId) => {
    // YENİ YÖNTEM:
    showConfirmation({
      title: 'Bekleyenlere Taşı',
      message: 'Bu geri bildirimi "Bekleyenler" listesine geri almak istediğinizden emin misiniz?',
      confirmText: 'Taşı',
      onConfirm: async () => {
        try {
          const feedbackRef = doc(db, 'feedback', feedbackId);
          await updateDoc(feedbackRef, {
            status: 'pending',
            handledAt: null,
          });
          alert('Geri bildirim "Bekleyenler" listesine taşındı.');
        } catch (error) {
          console.error('Geri bildirim geri alma hatası:', error);
          alert('Hata: İşlem gerçekleştirilemedi.');
        }
      }
    });
  };

  // Geri Bildirimi Kalıcı Olarak Silme
  const handleDeleteFeedback = async (feedbackId) => {
    // YENİ YÖNTEM:
    showConfirmation({
      title: 'Geri Bildirimi Sil',
      message: 'Bu geri bildirimi KALICI olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.',
      confirmText: 'Kalıcı Olarak Sil',
      onConfirm: async () => {
        try {
          const feedbackRef = doc(db, 'feedback', feedbackId);
          await deleteDoc(feedbackRef);
          alert('Geri bildirim kalıcı olarak silindi.');
        } catch (error) {
          console.error('Geri bildirim silme hatası:', error);
          alert('Hata: Geri bildirim silinemedi.');
        }
      }
    });
  };

  return (
    <div>
      <h2>Geri Bildirim Gelen Kutusu</h2>
      <div className="tabs">
        <button 
          className={activeTab === 'pending' ? 'active' : ''}
          onClick={() => setActiveTab('pending')}
        >
          Bekleyenler
        </button>
        <button 
          className={activeTab === 'archived' ? 'active' : ''}
          onClick={() => setActiveTab('archived')}
        >
          Arşivlenenler
        </button>
      </div>
      <div className="report-list">
        {loading && <p>Geri bildirimler yükleniyor...</p>}
        {!loading && feedback.length === 0 && (
          <p>Gösterilecek geri bildirim bulunmuyor.</p>
        )}
        {!loading &&
          feedback.map((item) => (
            <div key={item.id} className="report-item">
              <div className="report-header">
                <h3>Gönderen: {item.reporterName || 'Bilinmeyen'}</h3>
                <span>{item.createdAt.toLocaleString('tr-TR')}</span>
              </div>
              <div className="report-meta">
                <p><span>Kullanıcı ID:</span> {item.reporterId}</p>
              </div>
              <h4>Geri Bildirim Metni:</h4>
              <div className="report-content">
                <p>"{item.text}"</p>
              </div>
              <div className="report-actions">
                {activeTab === 'pending' ? (
                  <>
                    <button 
                      className="action-reject"
                      onClick={() => handleArchive(item.id)}
                    >
                      Arşivle
                    </button>
                    <button 
                      className="action-approve"
                      onClick={() => handleDeleteFeedback(item.id)}
                    >
                      Sil
                    </button>
                  </>
                ) : (
                  <>
                    <button 
                      className="secondary"
                      onClick={() => handleUnarchive(item.id)}
                    >
                      Bekleyenlere Taşı
                    </button>
                    <button 
                      className="action-approve"
                      onClick={() => handleDeleteFeedback(item.id)}
                    >
                      Kalıcı Olarak Sil
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

export default FeedbackManagement;