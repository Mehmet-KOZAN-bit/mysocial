// src/Announcements.js (YENİ DOSYA - TAM KOD)
import React, { useState } from 'react';
import { 
  collection, 
  addDoc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from './firebase';

// Yeni "Duyuru Gönder" sayfası
function Announcements() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setFeedback({ type: 'error', message: 'Başlık ve mesaj alanları boş bırakılamaz.' });
      return;
    }
    
    setLoading(true);
    setFeedback({ type: '', message: '' });

    try {
      // 'announcements' adında yeni bir koleksiyona duyuruyu ekle
      await addDoc(collection(db, 'announcements'), {
        title: title,
        message: message,
        createdAt: serverTimestamp() // Otomatik tarih
      });
      
      setFeedback({ type: 'success', message: 'Duyuru başarıyla tüm kullanıcılara gönderildi!' });
      setTitle('');
      setMessage('');

    } catch (error) {
      console.error("Duyuru gönderme hatası:", error);
      setFeedback({ type: 'error', message: 'Hata: Duyuru gönderilemedi.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>Duyuru Gönder</h2>
      <p>
        Buradan göndereceğiniz duyurular, mobil uygulamadaki "Bildirimler"
        sayfasında tüm kullanıcılar tarafından görünecektir.
      </p>
      
      {/* report-item stilini form için yeniden kullanıyoruz.
        CSS dosyasında <textarea> için bir stil eklememiz iyi olabilir.
        Ama şimdilik bioInput gibi çalışması için ona benzer stiller kullanalım.
      */}
      <form onSubmit={handleSubmit} className="report-item" style={{ maxWidth: '700px' }}>
        <div className="modal-body" style={{gap: '1.5rem'}}>
          <div>
            <label>Duyuru Başlığı</label>
            <input 
              type="text" 
              placeholder="Örn: Yeni Güncelleme!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ width: '95%' }} // Stili inline verdik
            />
          </div>
          
          <div>
            <label>Duyuru Mesajı</label>
            <textarea 
              placeholder="Duyuru içeriğini buraya yazın..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              // Stilleri manuel olarak index.css'ten alıyoruz
              style={{
                width: '95%',
                minHeight: '150px',
                padding: '0.75rem',
                borderRadius: '4px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-primary)',
                color: 'var(--text-primary)',
                fontFamily: 'inherit',
                fontSize: '1rem',
                resize: 'vertical'
              }}
            />
          </div>
          
          <div className="modal-footer" style={{marginTop: 0, padding: 0}}>
            <button type="submit" className="primary" disabled={loading}>
              {loading ? 'Gönderiliyor...' : 'Duyuruyu Gönder'}
            </button>
          </div>
          
          {feedback.message && (
            <p style={{ 
              color: feedback.type === 'error' ? 'var(--color-red)' : 'var(--color-green)',
              marginTop: '1rem',
              textAlign: 'center'
            }}>
              {feedback.message}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

export default Announcements;