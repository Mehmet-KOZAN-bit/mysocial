// src/ReportManagement.js (GÜNCELLENDİ)
import React, { useState, useEffect } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  orderBy,
  runTransaction
} from 'firebase/firestore';
import { db } from './firebase';
import { useModal } from './ModalContext'; // <-- Zaten importlu

function ReportManagement() {
  const [activeTab, setActiveTab] = useState('pending');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showConfirmation, showAlert } = useModal(); // <-- showAlert'ı AL

  useEffect(() => {
    // ... (useEffect'in içi aynı, değişiklik yok) ...
    setLoading(true);
    const q = query(
      collection(db, 'reports'),
      where('status', '==', activeTab),
      orderBy('createdAt', 'desc') 
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reportsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt ? doc.data().createdAt.toDate() : new Date()
      }));
      setReports(reportsData);
      setLoading(false);
    }, (error) => {
      console.error("Firestore sorgu hatası (Dizin eksik olabilir):", error);
      if (error.code === 'failed-precondition') {
        showAlert({ title: 'Hata', message: 'Firestore dizini eksik. Lütfen tarayıcı konsolundaki linke tıklayarak gerekli dizini oluşturun.'});
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [activeTab, showAlert]); // <-- showAlert'ı bağımlılığa ekle

  // Rapor Reddetme
  const handleRejectReport = async (reportId) => {
    showConfirmation({
      title: 'Raporu Reddet',
      message: 'Bu raporu "Reddet" olarak işaretlemek istediğinizden emin misiniz? İçerik silinmeyecek.',
      confirmText: 'Reddet',
      onConfirm: async () => {
        try {
          const reportRef = doc(db, 'reports', reportId);
          await updateDoc(reportRef, { status: 'rejected', handledAt: new Date() });
          showAlert({ title: 'Başarılı', message: 'Rapor reddedildi.' });
        } catch (error) {
          console.error('Rapor reddetme hatası:', error);
          showAlert({ title: 'Hata', message: 'Rapor reddedilemedi.' });
        }
      }
    });
  };

  // Rapor Onaylama (İçeriği Silme)
  const handleApproveReport = async (report) => {
    showConfirmation({
      title: 'Raporu Onayla',
      message: 'Bu raporu "Onayla" ve şikayet edilen içeriği silmek istediğinizden emin misiniz?',
      confirmText: 'Onayla ve Sil',
      onConfirm: async () => {
        try {
          await runTransaction(db, async (transaction) => {
            // ... (transaction kodu aynı) ...
            let contentRef;
            if (report.contentType === 'quote') {
              contentRef = doc(db, 'quotes', report.contentId);
            } else if (report.contentType === 'comment') {
              contentRef = doc(db, 'allComments', report.contentId);
            } else {
              throw new Error('Bilinmeyen içerik tipi: ' + report.contentType);
            }
            const contentDoc = await transaction.get(contentRef);
            if (contentDoc.exists()) transaction.delete(contentRef);
            const reportRef = doc(db, 'reports', report.id);
            transaction.update(reportRef, { status: 'approved', handledAt: new Date() });
          });
          showAlert({ title: 'Başarılı', message: 'Rapor onaylandı ve içerik silindi.' });
        } catch (error) {
          console.error('Rapor onaylama hatası:', error);
          showAlert({ title: 'Hata', message: 'Rapor onaylanamadı. ' + error.message });
        }
      }
    });
  };

  // Kullanıcıyı Yasakla (İçeriği de siler)
  const handleBanUser = async (report) => {
     showConfirmation({
      title: 'YASAKLA VE SİL',
      message: `BU İŞLEM GERİ ALINAMAZ! Kullanıcıyı (${report.contentAuthorId}) kalıcı olarak yasaklamak, içeriği silmek ve raporu onaylamak istediğinizden emin misiniz?`,
      confirmText: 'Evet, Yasakla ve Sil',
      onConfirm: async () => {
        try {
          // 1. İçeriği Sil ve Raporu Onayla
          await runTransaction(db, async (transaction) => {
            // ... (transaction kodu aynı) ...
            let contentRef;
            if (report.contentType === 'quote') {
              contentRef = doc(db, 'quotes', report.contentId);
            } else if (report.contentType === 'comment') {
              contentRef = doc(db, 'allComments', report.contentId);
            } else {
              throw new Error('Bilinmeyen içerik tipi: ' + report.contentType);
            }
            const contentDoc = await transaction.get(contentRef);
            if (contentDoc.exists()) transaction.delete(contentRef);
            const reportRef = doc(db, 'reports', report.id);
            transaction.update(reportRef, { status: 'approved', handledAt: new Date() });
          });
          
          // 2. Kullanıcıyı Yasakla
          const userRef = doc(db, 'users', report.contentAuthorId);
          await updateDoc(userRef, {
            isBanned: true,
            bannedAt: new Date(),
            banReason: `Rapor ID: ${report.id} - ${report.reason}`
          });
          showAlert({ title: 'Başarılı', message: 'Kullanıcı başarıyla yasaklandı ve içerik silindi.'});
        } catch (error) {
           console.error('Kullanıcı yasaklama hatası:', error);
           showAlert({ title: 'Hata', message: 'İşlem tamamlanamadı. ' + error.message });
        }
      }
    });
  };

  return (
    <div>
      <h2>Rapor Yönetimi</h2>
      <div className="tabs">
        {/* ... (tab butonları aynı) ... */}
        <button className={activeTab === 'pending' ? 'active' : ''} onClick={() => setActiveTab('pending')}>Bekleyen Raporlar</button>
        <button className={activeTab === 'approved' ? 'active' : ''} onClick={() => setActiveTab('approved')}>Onaylananlar</button>
        <button className={activeTab === 'rejected' ? 'active' : ''} onClick={() => setActiveTab('rejected')}>Reddedilenler</button>
      </div>
      <div className="report-list">
        {loading && <p>Raporlar yükleniyor...</p>}
        {!loading && reports.length === 0 && (
          <p>Gösterilecek rapor bulunmuyor.</p>
        )}
        {!loading &&
          reports.map((report) => (
            <div key={report.id} className="report-item">
              {/* ... (kart içeriği aynı) ... */}
              <div className="report-header">
                <h3>Rapor Nedeni: {report.reason}</h3>
                <span>{report.createdAt.toLocaleString('tr-TR')}</span>
              </div>
              <div className="report-meta">
                <p><span>Raporlayan:</span> {report.reporterName || 'Bilinmiyor'} (ID: {report.reporterId})</p>
                <p><span>Şikayet Edilen:</span> (ID: {report.contentAuthorId})</p>
                <p><span>İçerik Tipi:</span> {report.contentType}</p>
                <p><span>İçerik ID:</span> {report.contentId}</p>
              </div>
              <h4>Şikayet Edilen İçerik:</h4>
              <div className="report-content">
                <p>"{report.contentText}"</p>
              </div>
              {activeTab === 'pending' && (
                <div className="report-actions">
                  <button className="action-approve" onClick={() => handleApproveReport(report)}>Onayla (İçeriği Sil)</button>
                  <button className="action-ban" onClick={() => handleBanUser(report)}>Onayla, Sil VE KULLANICIYI YASAKLA</button>
                   <button className="action-reject" onClick={() => handleRejectReport(report.id)}>Reddet</button>
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
}

export default ReportManagement;