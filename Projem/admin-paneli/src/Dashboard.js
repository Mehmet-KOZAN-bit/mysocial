// src/Dashboard.js (GÜNCELLENDİ - Import Hatası Düzeltildi)
import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  Timestamp,
  orderBy, // <-- HATA BURADAYDI, EKLENDİ
  limit    // <-- HATA BURADAYDI, EKLENDİ
} from 'firebase/firestore';
import { db } from './firebase';

// Adım 0'da yüklediğimiz kütüphaneleri import et
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement // <-- Pasta grafik için
} from 'chart.js';
import { Line, Pie } from 'react-chartjs-2'; // <-- Grafik bileşenleri

// ChartJS'i kur
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// Grafik verisini işlemek için yardımcı fonksiyon
const processDataForChart = (docs, days = 30) => {
  // 1. Günler için boş bir etiket dizisi oluştur (örn: "01 Kas", "02 Kas"...)
  const labels = [];
  const dataMap = new Map();
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const label = date.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
    labels.push(label);
    dataMap.set(label, 0); // Başlangıç değeri 0
  }

  // 2. Firestore'dan gelen veriyi işle ve map'i doldur
  docs.forEach(doc => {
    if (doc.createdAt && doc.createdAt.toDate) {
      const date = doc.createdAt.toDate();
      const label = date.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
      
      if (dataMap.has(label)) {
        dataMap.set(label, dataMap.get(label) + 1);
      }
    }
  });

  // 3. Map'i bir diziye dönüştür
  const data = labels.map(label => dataMap.get(label));
  
  return { labels, data };
};

// Kategori verisini işlemek için yardımcı fonksiyon
const processCategoryData = (docs) => {
  const categoryMap = new Map();
  
  docs.forEach(doc => {
    const category = doc.category || 'Diğer';
    categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
  });
  
  const labels = Array.from(categoryMap.keys());
  const data = Array.from(categoryMap.values());
  
  return { labels, data };
};


// Grafik seçenekleri
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#e2e8f0' } },
  },
  scales: {
    x: { ticks: { color: '#a0aec0' }, grid: { color: '#4a5568' } },
    y: { ticks: { color: '#a0aec0' }, grid: { color: '#4a5568' } }
  }
};

function Dashboard() {
  const [userData, setUserData] = useState(null);
  const [quoteData, setQuoteData] = useState(null);
  const [categoryData, setCategoryData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChartData = async () => {
      setLoading(true);
      try {
        // 1. Son 30 günün tarihini al
        const now = new Date();
        const thirtyDaysAgoDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
        const thirtyDaysAgoTimestamp = Timestamp.fromDate(thirtyDaysAgoDate);

        // 2. Yeni Kullanıcılar Sorgusu
        const usersQuery = query(
          collection(db, 'users'),
          where('createdAt', '>=', thirtyDaysAgoTimestamp) // <-- DİZİN GEREKTİRİR!
        );
        
        // 3. Yeni Sözler Sorgusu
        const quotesQuery = query(
          collection(db, 'quotes'),
          where('createdAt', '>=', thirtyDaysAgoTimestamp) // <-- DİZİN GEREKTİRİR!
        );
        
        // 4. Kategori Sorgusu (Tüm sözleri çekmek pahalı olabilir, son 500'ü alalım)
        const categoryQuery = query(
            collection(db, 'quotes'),
            orderBy('createdAt', 'desc'), // <-- Bu satır hata veriyordu
            limit(500)                     // <-- Bu satır hata veriyordu
        );

        const [userSnap, quoteSnap, categorySnap] = await Promise.all([
          getDocs(usersQuery),
          getDocs(quotesQuery),
          getDocs(categoryQuery)
        ]);

        // Verileri işle
        const processedUsers = processDataForChart(userSnap.docs.map(d => d.data()), 30);
        const processedQuotes = processDataForChart(quoteSnap.docs.map(d => d.data()), 30);
        const processedCategories = processCategoryData(categorySnap.docs.map(d => d.data()));

        // Yeni Kullanıcılar Grafik Verisi
        setUserData({
          labels: processedUsers.labels,
          datasets: [{
            label: 'Günlük Yeni Kullanıcılar',
            data: processedUsers.data,
            borderColor: '#81E6D9',
            backgroundColor: 'rgba(129, 230, 217, 0.2)',
            fill: true,
          }]
        });

        // Yeni Sözler Grafik Verisi
        setQuoteData({
          labels: processedQuotes.labels,
          datasets: [{
            label: 'Günlük Paylaşılan Sözler',
            data: processedQuotes.data,
            borderColor: '#E53E3E',
            backgroundColor: 'rgba(229, 62, 62, 0.2)',
            fill: true,
          }]
        });
        
        // Kategori Pasta Grafik Verisi
        setCategoryData({
            labels: processedCategories.labels,
            datasets: [{
                label: 'Söz Kategorileri (Son 500)',
                data: processedCategories.data,
                backgroundColor: [
                  '#E53E3E', '#38A169', '#3182CE', '#D69E2E', '#805AD5', '#D53F8C'
                ],
                borderColor: '#1a202c',
                borderWidth: 2,
            }]
        });

      } catch (error) {
        console.error("Analitik verileri alınırken hata:", error);
        if (error.code === 'failed-precondition') {
          alert("HATA: Firestore dizini eksik.\n\nGrafikleri görebilmek için (users -> createdAt ve quotes -> createdAt) yeni dizinler oluşturmanız gerekiyor. Lütfen tarayıcı konsolundaki linklere tıklayarak bu dizinleri oluşturun.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();
  }, []);

  return (
    <div>
      <h1>Ana Panel (Analitik)</h1>
      <p>Uygulamanızın son 30 günlük performansı.</p>
      
      {loading ? (
        <div className="loading-container">Grafikler yükleniyor...</div>
      ) : (
        <div className="stat-card-grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
          
          {/* Ana Grafikler (Sol Taraf) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Yeni Kullanıcı Grafiği */}
            <div className="stat-card" style={{ height: '300px' }}>
              <h3 className="stat-card-title">Son 30 Gün: Yeni Kullanıcılar</h3>
              {userData && <Line options={chartOptions} data={userData} />}
            </div>
            
            {/* Yeni Sözler Grafiği */}
            <div className="stat-card" style={{ height: '300px' }}>
              <h3 className="stat-card-title">Son 30 Gün: Paylaşılan Sözler</h3>
              {quoteData && <Line options={chartOptions} data={quoteData} />}
            </div>
          </div>
          
          {/* Kategori Grafiği (Sağ Taraf) */}
          <div className="stat-card" style={{ height: 'calc(600px + 1.5rem)' }}>
            <h3 className="stat-card-title">Popüler Kategoriler (Son 500 Söz)</h3>
            <div style={{ height: '90%', display: 'flex', alignItems: 'center' }}>
              {categoryData && <Pie 
                data={categoryData} 
                options={{ 
                    responsive: true, 
                    maintainAspectRatio: false,
                    plugins: { legend: { position: 'bottom', labels: { color: '#e2e8f0' } } }
                }} 
              />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;