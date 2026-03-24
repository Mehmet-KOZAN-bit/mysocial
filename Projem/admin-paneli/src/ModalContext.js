// src/ModalContext.js (GÜNCELLENDİ - TAM KOD)

import React, { useState, createContext, useContext } from 'react';

// 1. Context'i oluştur (Aynı)
const ModalContext = createContext();

// 2. Modalı kullanmak için "hook" (Aynı, ama artık { showAlert, showConfirmation } döndürecek)
export const useModal = () => {
  return useContext(ModalContext);
};

// 3. ONAY MODALI (Confirm) - (Değişiklik yok)
const ConfirmModal = ({ title, message, onConfirm, onCancel, confirmText, cancelText }) => {
  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '450px' }}>
        <div className="modal-header" style={{ marginBottom: '1rem' }}>
          <h2>{title}</h2>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: '1.1rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
            {message}
          </p>
        </div>
        <div className="confirm-actions">
          <button 
            onClick={onCancel} 
            className="confirm-button secondary"
          >
            {cancelText || 'İptal'}
          </button>
          <button 
            onClick={onConfirm} 
            className="confirm-button danger"
          >
            {confirmText || 'Onayla'}
          </button>
        </div>
      </div>
    </div>
  );
};

//#################################################################
//##### YENİ EKLENDİ: BİLGİ MODALI (Alert) #####
//#################################################################
const InfoModal = ({ title, message, onClose, buttonText }) => {
  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '450px' }}>
        <div className="modal-header" style={{ marginBottom: '1rem' }}>
          <h2>{title}</h2>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: '1.1rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>
            {message}
          </p>
        </div>
        <div className="confirm-actions" style={{ justifyContent: 'flex-end' }}>
          <button 
            onClick={onClose} 
            className="confirm-button primary" // Mavi "Tamam" butonu
          >
            {buttonText || 'Tamam'}
          </button>
        </div>
      </div>
    </div>
  );
};
//#################################################################
//##### YENİ BİLEŞEN BİTİŞİ #####
//#################################################################


// 4. Modal Sağlayıcı (Provider) - (GÜNCELLENDİ)
export const ModalProvider = ({ children }) => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    modalType: null, // 'confirm' veya 'info'
    props: {}        // Modal'ın alacağı tüm proplar
  });

  // Onay penceresi açan fonksiyon (GÜNCELLENDİ)
  const showConfirmation = (props) => {
    setModalState({
      isOpen: true,
      modalType: 'confirm',
      props: {
        ...props,
        onConfirm: () => {
          setModalState({ isOpen: false, modalType: null, props: {} });
          if(props.onConfirm) props.onConfirm();
        },
        onCancel: () => {
          setModalState({ isOpen: false, modalType: null, props: {} });
          if(props.onCancel) props.onCancel();
        }
      }
    });
  };
  
  //#################################################################
  //##### YENİ EKLENDİ: Bilgi penceresi açan fonksiyon (Alert) #####
  //#################################################################
  const showAlert = (props) => {
    setModalState({
      isOpen: true,
      modalType: 'info',
      props: {
        ...props,
        onClose: () => {
          setModalState({ isOpen: false, modalType: null, props: {} });
          if(props.onClose) props.onClose();
        }
      }
    });
  };
  //#################################################################
  //##### YENİ FONKSİYON BİTİŞİ #####
  //#################################################################

  // Artık iki fonksiyonu da dışarıya veriyoruz
  const value = {
    showConfirmation,
    showAlert
  };

  return (
    <ModalContext.Provider value={value}>
      {children}
      
      {/* GÜNCELLENDİ: Hangi modalın açılacağını kontrol et */}
      {modalState.isOpen && modalState.modalType === 'confirm' && (
        <ConfirmModal {...modalState.props} />
      )}
      {modalState.isOpen && modalState.modalType === 'info' && (
        <InfoModal {...modalState.props} />
      )}
    </ModalContext.Provider>
  );
};