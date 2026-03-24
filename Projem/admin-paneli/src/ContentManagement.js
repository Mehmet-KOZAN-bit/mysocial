// src/ContentManagement.js (GÜNCELLENDİ)
import React, { useState, useEffect } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  startAfter,
  getDocs,
  doc,
  deleteDoc
} from 'firebase/firestore';
import { db } from './firebase';
import { useModal } from './ModalContext'; // <-- Zaten importlu

function ContentManagement() {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastVisible, setLastVisible] = useState(null);
  const { showConfirmation, showAlert } = useModal(); // <-- showAlert'ı AL

  const QUOTES_PER_PAGE = 10;

  const fetchQuotes = async (next = true) => {
    // ... (Bu fonksiyon aynı) ...
    setLoading(true);
    try {
      let q = query(
        collection(db, 'quotes'),
        orderBy('createdAt', 'desc'), 
        limit(QUOTES_PER_PAGE)
      );
      if (next && lastVisible) {
        q = query(q, startAfter(lastVisible));
      }
      const docSnap = await getDocs(q);
      const quotesData = docSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      setQuotes(quotesData);
      setLastVisible(docSnap.docs[docSnap.docs.length - 1]);
    } catch (error) {
      console.error("Sözler alınamadı:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes(false);
  }, []);

  const handleDeleteQuote = async (quoteId) => {
    showConfirmation({
      title: 'Sözü Sil',
      message: 'Bu sözü kalıcı olarak silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.',
      confirmText: 'Kalıcı Olarak Sil',
      onConfirm: async () => {
        try {
          const quoteRef = doc(db, 'quotes', quoteId);
          await deleteDoc(quoteRef);
          setQuotes(quotes.filter(q => q.id !== quoteId));
          showAlert({ title: 'Başarılı', message: 'Söz başarıyla silindi.' });
        } catch (error) {
          console.error("Silme hatası:", error);
          showAlert({ title: 'Hata', message: 'Söz silinemedi.' });
        }
      }
    });
  };

  return (
    <div>
      <div className="page-header">
        <h2>İçerik Yönetimi (Sözler)</h2>
      </div>

      <table className="user-table">
        {/* ... (colgroup ve thead aynı) ... */}
        <colgroup>
          <col style={{ width: '15%' }} />
          <col style={{ width: '45%' }} />
          <col style={{ width: '15%' }} />
          <col style={{ width: '10%' }} />
          <col style={{ width: '15%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Yazar</th>
            <th>Söz Metni</th>
            <th>Kategori</th>
            <th>Beğeni</th>
            <th>Eylemler</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="5" style={{ textAlign: 'center' }}>Yükleniyor...</td></tr>
          ) : quotes.length === 0 ? (
            <tr><td colSpan="5" style={{ textAlign: 'center' }}>Paylaşılmış söz bulunamadı.</td></tr>
          ) : (
            quotes.map(quote => (
              <tr key={quote.id}>
                <td>{quote.authorFullName || '(Bilinmiyor)'}</td>
                <td>"{quote.text}"</td>
                <td>{quote.category}</td>
                <td>{quote.likeCount || 0}</td>
                <td>
                  <button
                    className="action-button action-approve"
                    onClick={() => handleDeleteQuote(quote.id)}
                  >
                    Sil
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="pagination-controls">
        <button onClick={() => fetchQuotes(true)} disabled={!lastVisible || loading}>
          Daha Fazla Yükle
        </button>
      </div>
    </div>
  );
}

export default ContentManagement;