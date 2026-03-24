import React, {useState, useEffect, useRef} from 'react';
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform, ActivityIndicator,
  FlatList, Modal, Image, ScrollView, Keyboard, TouchableWithoutFeedback
} from 'react-native';

// Firebase SDK'leri
import { initializeApp } from "firebase/app";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut
} from "firebase/auth";
import {
  getFirestore, collection, addDoc, onSnapshot, query,
  serverTimestamp, doc, setDoc, getDoc, where, updateDoc, getDocs,
  runTransaction, orderBy, arrayUnion, arrayRemove, deleteDoc
} from "firebase/firestore";

// İkon kütüphaneleri
import FeatherIcon from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

// AdMob
import mobileAds, { RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';

// AdUnit ID (Test için TestIds.REWARDED kullanıyoruz, canlıda kendi ID'ni koyarsın)
const adUnitId = __DEV__ ? TestIds.REWARDED : 'ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx';

// --- AYARLAR VE SABİTLER ---
const avatars = [ { id: 'av1', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Mimi&backgroundColor=b6e3f4' }, { id: 'av2', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Leo&backgroundColor=ffdfbf' }, { id: 'av3', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Loki&backgroundColor=d1d4f9' }, { id: 'av4', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Max&backgroundColor=c0aede' }, { id: 'av5', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Gizmo&backgroundColor=ffd5dc' }, { id: 'av6', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Sheba&radius=50&backgroundColor=b6e3f4' }, { id: 'av7', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Charlie&radius=50&backgroundColor=ffdfbf' }, { id: 'av8', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Zoe&radius=50&backgroundColor=d1d4f9' }, ];
const getAvatarUri = (avatarId) => { const avatar = avatars.find(a => a.id === avatarId); return avatar ? avatar.uri : null; };

// Firebase Config
const firebaseConfig = { apiKey: "AIzaSyCePVnWVWIJZ9i-GiW2x-A4_42DJL33jlo", authDomain: "alim-520d5.firebaseapp.com", projectId: "alim-520d5", storageBucket: "alim-520d5.appspot.com", messagingSenderId: "332157759343", appId: "1:332157759343:web:e893d132656c39b964c29a", measurementId: "G-H73XD0CWEB" };
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const generateUniqueUserTag = async () => { while (true) { const tag = Math.floor(100000000000 + Math.random() * 900000000000).toString(); const q = query(collection(db, "users"), where("userTag", "==", tag)); const querySnapshot = await getDocs(q); if (querySnapshot.empty) { return tag; } } };

// --- YENİ ÖZEL ALERT BİLEŞENİ ---
const CustomAlert = ({ visible, title, message, buttons, onClose }) => {
    return (
        <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
            <View style={styles.alertOverlay}>
                <View style={styles.alertBox}>
                    {title && <Text style={styles.alertTitle}>{title}</Text>}
                    <Text style={styles.alertMessage}>{message}</Text>
                    <View style={styles.alertButtonContainer}>
                        {buttons.map((btn, index) => (
                            <TouchableOpacity 
                                key={index} 
                                style={[styles.alertButton, btn.style === 'cancel' ? styles.alertButtonCancel : styles.alertButtonConfirm]} 
                                onPress={() => {
                                    if(btn.onPress) btn.onPress();
                                    onClose();
                                }}
                            >
                                <Text style={[styles.alertButtonText, btn.style === 'cancel' ? styles.alertButtonTextCancel : styles.alertButtonTextConfirm]}>
                                    {btn.text}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </View>
        </Modal>
    );
};

// --- EKRANLAR ---

// 1. AUTH SCREEN
const AuthScreen = ({ showAlert }) => {
    const [activeTab, setActiveTab] = useState('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [age, setAge] = useState('');

    const handleSignUp = async () => {
        if (!email || !password || !fullName || !age) { 
            showAlert('Hata', 'Lütfen tüm alanları doldurun.', [{ text: 'Tamam' }]); 
            return; 
        }
        
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const newUserTag = await generateUniqueUserTag();
            
            await setDoc(doc(db, "users", userCredential.user.uid), {
                fullName: fullName,
                age: age,
                email: email,
                bio: 'Merhaba, ben yeni bir kullanıcıyım!',
                avatarId: 'av1',
                userTag: newUserTag,
                friends: [],
                settings: { showReadReceipts: true, allowFriendRequests: true },
                blockedUsers: [],
                dailyMatchCount: 0, // Yeni eklenen alan
                lastMatchTimestamp: serverTimestamp() // Yeni eklenen alan
            });
            showAlert('Başarılı', 'Hesabınız oluşturuldu!', [{ text: 'Harika' }]);
        } catch (error) { showAlert('Kayıt Başarısız', error.message, [{ text: 'Tamam' }]); }
    };

    const handleSignIn = () => {
        if (!email || !password) { showAlert('Hata', 'Lütfen e-posta ve şifrenizi girin.', [{ text: 'Tamam' }]); return; }
        signInWithEmailAndPassword(auth, email, password).catch(() => showAlert('Giriş Başarısız', 'E-posta veya şifre hatalı.', [{ text: 'Tekrar Dene' }]));
    };

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.authContainer}>
                <View style={styles.authHeader}>
                    <MaterialCommunityIcons name="ghost" size={80} color="#81E6D9" />
                    <Text style={styles.authTitle}>Ruh Eşi</Text>
                    <Text style={styles.authSubtitle}>Anonim sohbet ve yeni arkadaşlıklar.</Text>
                </View>

                <View style={styles.tabContainer}>
                    <TouchableOpacity style={[styles.tabButton, activeTab === 'login' && styles.activeTab]} onPress={() => setActiveTab('login')}>
                        <Text style={[styles.tabButtonText, activeTab === 'login' && styles.activeTabText]}>Giriş</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.tabButton, activeTab === 'register' && styles.activeTab]} onPress={() => setActiveTab('register')}>
                        <Text style={[styles.tabButtonText, activeTab === 'register' && styles.activeTabText]}>Kayıt</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.formContainer}>
                    {activeTab === 'register' && (
                        <>
                            <TextInput placeholder="Ad Soyad / Takma Ad" placeholderTextColor="#a0aec0" style={styles.input} value={fullName} onChangeText={setFullName} />
                            <TextInput placeholder="Yaşınız" placeholderTextColor="#a0aec0" style={styles.input} value={age} onChangeText={setAge} keyboardType="numeric" maxLength={2} />
                        </>
                    )}
                    <TextInput placeholder="E-posta" placeholderTextColor="#a0aec0" style={styles.input} keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={(t) => setEmail(t.toLowerCase())} />
                    <TextInput placeholder="Şifre" placeholderTextColor="#a0aec0" style={styles.input} secureTextEntry value={password} onChangeText={setPassword} />

                    <TouchableOpacity style={styles.actionButton} onPress={activeTab === 'login' ? handleSignIn : handleSignUp}>
                        <Text style={styles.actionButtonText}>{activeTab === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
    );
};

// 2. SOULMATE SCREEN (GÜNCELLENDİ: Reklam ve Limit Sistemi)
const SoulmateScreen = ({ user, onNavigateToChat, showAlert }) => {
    const [isSearching, setIsSearching] = useState(false);
    const [statusText, setStatusText] = useState('Seni anlayan birini bulmak için dokun.');
    const [rewardedAd, setRewardedAd] = useState(null);
    const [adLoaded, setAdLoaded] = useState(false);
    
    const searchTimeoutRef = useRef(null);
    const unsubscribeQueueRef = useRef(null);

    // Reklamı yükle (Preload)
    useEffect(() => {
        const ad = RewardedAd.createForAdRequest(adUnitId, {
            requestNonPersonalizedAdsOnly: true,
        });

        const unsubscribeLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
            setAdLoaded(true);
        });

        const unsubscribeEarned = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
            // Reklam izlendi, eşleşmeyi başlat
            startMatchingProcess(true); 
        });

        ad.load();
        setRewardedAd(ad);

        return () => {
            unsubscribeLoaded();
            unsubscribeEarned();
        };
    }, []); // Component mount olduğunda çalışır

    const stopSearch = async (message) => {
        setIsSearching(false);
        setStatusText(message);
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        if (unsubscribeQueueRef.current) unsubscribeQueueRef.current();
        
        try {
            const myQueueRef = doc(db, 'soulmateQueue', user.uid);
            const docSnap = await getDoc(myQueueRef);
            if (docSnap.exists()) {
                await deleteDoc(myQueueRef);
            }
        } catch (e) {
            console.log("Kuyruk silme hatası (önemsiz):", e);
        }
    };

    // Limit kontrolü ve başlatma mantığı
    const checkLimitAndStart = async () => {
        const now = new Date();
        const lastMatch = user.lastMatchTimestamp ? user.lastMatchTimestamp.toDate() : new Date(0);
        const hoursPassed = (now.getTime() - lastMatch.getTime()) / (1000 * 60 * 60);
        const dailyCount = user.dailyMatchCount || 0;

        // 1. Durum: 12 saat geçmişse süre dolmuş demektir, ücretsiz eşleşme
        if (hoursPassed >= 12) {
            // Sayacı sıfırla ve başlat
            await updateDoc(doc(db, 'users', user.uid), { dailyMatchCount: 0 });
            startMatchingProcess(false);
            return;
        }

        // 2. Durum: Limit dolmuş mu?
        if (dailyCount >= 5) {
            const remainingHours = (12 - hoursPassed).toFixed(1);
            showAlert('Limit Doldu', `Günlük 5 reklam izleme hakkını doldurdun. Tekrar eşleşmek için ${remainingHours} saat beklemelisin.`, [{ text: 'Tamam' }]);
            return;
        }

        // 3. Durum: Reklam izleme teklifi
        showAlert(
            'Hızlı Eşleşme', 
            `12 saat bekleme süresindesin. Reklam izleyerek hemen eşleşebilirsin.\n\nKalan Hakkın: ${5 - dailyCount}/5`, 
            [
                { text: 'Bekleyeceğim', style: 'cancel' },
                { 
                    text: adLoaded ? 'Reklam İzle & Eşleş' : 'Reklam Yükleniyor...', 
                    onPress: () => {
                        if (adLoaded && rewardedAd) {
                            rewardedAd.show();
                        } else {
                            showAlert('Hata', 'Reklam henüz hazır değil, lütfen birkaç saniye sonra tekrar dene.', [{text:'Tamam'}]);
                            // Yeniden yüklemeyi tetikle
                            if(rewardedAd) rewardedAd.load();
                        }
                    } 
                }
            ]
        );
    };

    const startMatchingProcess = async (incrementCount) => {
        if (isSearching) return;
        setIsSearching(true);
        setStatusText('Ruh eşin aranıyor...');

        try {
            // Veritabanını güncelle
            const updateData = {
                lastMatchTimestamp: serverTimestamp()
            };
            if (incrementCount) {
                updateData.dailyMatchCount = (user.dailyMatchCount || 0) + 1;
            }

            await updateDoc(doc(db, 'users', user.uid), updateData);

            const queueRef = collection(db, 'soulmateQueue');
            const q = query(queueRef, where('userId', '!=', user.uid));
            const availableUsersSnapshot = await getDocs(q);

            const availableNonFriendsDocs = availableUsersSnapshot.docs.filter(doc => {
                const partnerUserId = doc.data().userId;
                return !(user.friends && user.friends.includes(partnerUserId));
            });

            if (availableNonFriendsDocs.length > 0) {
                const partner = availableNonFriendsDocs[0].data();
                const partnerId = partner.userId;
                const chatId = [user.uid, partnerId].sort().join('_');

                await runTransaction(db, async (transaction) => {
                    transaction.delete(doc(db, 'soulmateQueue', partnerId));
                    transaction.set(doc(db, 'chats', chatId), {
                        users: [user.uid, partnerId],
                        isAnonymous: true,
                        createdAt: serverTimestamp(),
                        lastMessage: { text: 'Gizli bir sohbet başladı!', createdAt: serverTimestamp(), senderId: null },
                        participantsMessaged: [],
                        revealRequest: { senderId: null, status: 'none' },
                        hiddenBy: [],
                        lastMessageReadBy: [],
                        typing: []
                    });
                });
                onNavigateToChat(chatId, 'Gizli Sohbet', true);
                stopSearch('Eşleşme bulundu!');
                // Reklam objesini yenile
                if(rewardedAd) rewardedAd.load();
            } else {
                const myQueueRef = doc(db, 'soulmateQueue', user.uid);
                await setDoc(myQueueRef, { userId: user.uid, timestamp: serverTimestamp() });

                searchTimeoutRef.current = setTimeout(() => {
                    stopSearch('Kimse bulunamadı, tekrar dene.');
                    // Bulunamasa bile reklam izlenmiş sayılır (genelde böyledir), ama istersen geri alabilirsin.
                    // Şimdilik basit tutuyoruz.
                }, 30000);

                unsubscribeQueueRef.current = onSnapshot(myQueueRef, (docSnap) => {
                    if (!docSnap.exists()) {
                        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
                        const chatsRef = query(collection(db, 'chats'), where('users', 'array-contains', user.uid), where('isAnonymous', '==', true), orderBy('createdAt', 'desc'));
                        getDocs(chatsRef).then(chatSnapshot => {
                            if (!chatSnapshot.empty) {
                                const newChat = chatSnapshot.docs[0];
                                onNavigateToChat(newChat.id, 'Gizli Sohbet', true);
                                stopSearch('Eşleşme bulundu!');
                                if(rewardedAd) rewardedAd.load();
                            }
                        });
                        if (unsubscribeQueueRef.current) unsubscribeQueueRef.current();
                    }
                });
            }
        } catch (error) {
            console.error(error);
            stopSearch('Bir hata oluştu.');
            showAlert('Hata', 'Eşleşme sırasında bir sorun oluştu.', [{ text: 'Tamam' }]);
        }
    };

    useEffect(() => { return () => stopSearch('Seni anlayan birini bulmak için dokun.'); }, []);

    return (
        <View style={styles.soulmateContainer}>
            <View style={styles.glowEffect}>
                <MaterialCommunityIcons name="ghost" size={150} color={isSearching ? "#81E6D9" : "#a0aec0"} />
            </View>
            <Text style={styles.pageTitle}>Gizli Ruh Eşi</Text>
            <Text style={styles.soulmateSubtitle}>{statusText}</Text>
            {!isSearching && (
                <TouchableOpacity style={styles.soulmateButton} onPress={checkLimitAndStart}>
                    <Text style={styles.soulmateButtonText}>Ruh Eşini Bul</Text>
                </TouchableOpacity>
            )}
            {isSearching && <ActivityIndicator size="large" color="#81E6D9" style={{ marginTop: 30 }} />}
        </View>
    );
};

// 3. CHAT SCREEN
const ChatScreen = ({ route, user, goBack, showAlert }) => {
    const { chatId, isAnonymous } = route;
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [chatData, setChatData] = useState(null);
    const [isFriendTyping, setIsFriendTyping] = useState(false);
    const [headerTitle, setHeaderTitle] = useState(route.friendName || (isAnonymous ? 'Yabancı' : 'Arkadaş'));
    
    const friendId = chatData?.users.find(id => id !== user.uid);
    const isRequestReceiver = chatData?.revealRequest?.status === 'pending' && chatData?.revealRequest?.senderId !== user.uid;

    useEffect(() => {
        const chatRef = doc(db, 'chats', chatId);
        
        const unsubChat = onSnapshot(chatRef, async (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setChatData(data);
                
                if (data.typing && data.typing.includes(friendId)) setIsFriendTyping(true);
                else setIsFriendTyping(false);

                if (!data.isAnonymous) {
                    const partnerId = data.users.find(id => id !== user.uid);
                    if (partnerId) {
                        const userDoc = await getDoc(doc(db, 'users', partnerId));
                        if (userDoc.exists()) {
                            const uData = userDoc.data();
                            const title = uData.age ? `${uData.fullName}, ${uData.age}` : uData.fullName;
                            setHeaderTitle(title);
                        }
                    }
                }
            } else goBack();
        });

        const messagesRef = collection(db, `chats/${chatId}/messages`);
        const q = query(messagesRef, orderBy('createdAt', 'desc'));
        const unsubMsgs = onSnapshot(q, (snapshot) => {
            setMessages(snapshot.docs.map(doc => ({ _id: doc.id, ...doc.data() })));
        });

        return () => { unsubChat(); unsubMsgs(); };
    }, [chatId, friendId, user.uid]);

    const handleSend = async () => {
        if (inputText.trim() === '') return;
        const text = inputText; setInputText('');
        await addDoc(collection(db, `chats/${chatId}/messages`), {
            text, createdAt: serverTimestamp(), user: { _id: user.uid }, status: 'sent'
        });
        await updateDoc(doc(db, 'chats', chatId), {
            lastMessage: { text, createdAt: serverTimestamp(), senderId: user.uid },
            typing: arrayRemove(user.uid)
        });
    };

    const handleTyping = (text) => {
        setInputText(text);
        updateDoc(doc(db, 'chats', chatId), { typing: arrayUnion(user.uid) });
        setTimeout(() => { updateDoc(doc(db, 'chats', chatId), { typing: arrayRemove(user.uid) }); }, 2000);
    };

    const handleAcceptReveal = async () => {
        await updateDoc(doc(db, 'chats', chatId), { isAnonymous: false, revealRequest: { status: 'accepted' } });
        await addDoc(collection(db, `chats/${chatId}/messages`), { text: 'Kimlikler açıldı!', createdAt: serverTimestamp(), user: { _id: 'system' } });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={goBack} style={styles.backButton}>
                    <FeatherIcon name="chevron-left" size={28} color="#e2e8f0" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{headerTitle}</Text>
                
                {chatData?.isAnonymous && (
                    <TouchableOpacity onPress={async () => {
                        await updateDoc(doc(db, 'chats', chatId), { revealRequest: { senderId: user.uid, status: 'pending' } });
                        showAlert('İstek Gönderildi', 'Kimlik gösterme isteği karşı tarafa iletildi.', [{ text: 'Tamam' }]);
                    }} disabled={chatData?.revealRequest?.status === 'pending'}>
                        <FeatherIcon name="eye" size={24} color={chatData?.revealRequest?.status === 'pending' ? "#4a5568" : "#81E6D9"} />
                    </TouchableOpacity>
                )}
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
                <FlatList
                    data={messages}
                    inverted
                    keyExtractor={item => item._id}
                    renderItem={({ item }) => (
                        <View style={[styles.messageBubble, item.user._id === user.uid ? styles.sentBubble : styles.receivedBubble]}>
                            <Text style={styles.messageText}>{item.text}</Text>
                        </View>
                    )}
                />

                {isRequestReceiver && (
                    <View style={styles.revealBanner}>
                        <Text style={{color:'#fff', flex:1}}>Yabancı kimliğini göstermek istiyor.</Text>
                        <TouchableOpacity style={styles.revealAcceptBtn} onPress={handleAcceptReveal}><Text style={{fontWeight:'bold'}}>Kabul Et</Text></TouchableOpacity>
                    </View>
                )}

                {isFriendTyping && <Text style={styles.typingText}>Yazıyor...</Text>}

                <View style={styles.inputContainer}>
                    <TextInput style={styles.inputField} value={inputText} onChangeText={handleTyping} placeholder="Mesaj yaz..." placeholderTextColor="#a0aec0" />
                    <TouchableOpacity style={styles.sendBtn} onPress={handleSend}><FeatherIcon name="send" size={20} color="#fff" /></TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

// 4. MESSAGES SCREEN
const MessagesScreen = ({ user, onNavigateToChat }) => {
    const [chats, setChats] = useState([]);

    useEffect(() => {
        const q = query(collection(db, "chats"), where("users", "array-contains", user.uid), orderBy("lastMessage.createdAt", "desc"));
        const unsub = onSnapshot(q, async (snapshot) => {
            const list = await Promise.all(snapshot.docs.map(async d => {
                const data = d.data();
                if (data.hiddenBy?.includes(user.uid)) return null;
                const friendId = data.users.find(id => id !== user.uid);
                let friendName = 'Bilinmeyen';
                let avatarId = null;

                if (!data.isAnonymous && friendId) {
                    const uSnap = await getDoc(doc(db, 'users', friendId));
                    if (uSnap.exists()) { 
                        const uData = uSnap.data();
                        friendName = uData.age ? `${uData.fullName}, ${uData.age}` : uData.fullName;
                        avatarId = uData.avatarId; 
                    }
                } else {
                    friendName = 'Gizli Sohbet';
                }

                return { id: d.id, ...data, friendName, avatarId };
            }));
            setChats(list.filter(Boolean));
        });
        return () => unsub();
    }, [user.uid]);

    return (
        <View style={styles.pageContainer}>
            <Text style={styles.pageTitle}>Sohbetler</Text>
            {chats.length === 0 ? <Text style={styles.noContentText}>Henüz bir sohbetin yok.</Text> : (
                <FlatList
                    data={chats}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                        <TouchableOpacity style={styles.chatItem} onPress={() => onNavigateToChat(item.id, item.friendName, item.isAnonymous)}>
                            <View style={styles.chatAvatar}>
                                {item.isAnonymous ? <MaterialCommunityIcons name="ghost" size={24} color="#fff" /> : 
                                <Image source={{ uri: getAvatarUri(item.avatarId) }} style={{ width: 40, height: 40, borderRadius: 20 }} />}
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.chatName}>{item.friendName}</Text>
                                <Text style={styles.chatLastMsg} numberOfLines={1}>{item.lastMessage?.text}</Text>
                            </View>
                        </TouchableOpacity>
                    )}
                />
            )}
        </View>
    );
};

// 5. PROFILE SCREEN
const ProfileScreen = ({ user, showAlert }) => {
    const [isEditModalVisible, setEditModalVisible] = useState(false);

    const handleSignOutConfirm = () => {
        showAlert(
            'Çıkış Yap', 
            'Hesabından çıkış yapmak istediğine emin misin?', 
            [
                { text: 'İptal', style: 'cancel' },
                { text: 'Çıkış Yap', onPress: () => signOut(auth) }
            ]
        );
    };

    return (
        <ScrollView style={styles.pageContainer}>
            <View style={styles.profileHeader}>
                <Image source={{ uri: getAvatarUri(user.avatarId) }} style={styles.profileImage} />
                <Text style={styles.profileName}>
                    {user.fullName}{user.age ? `, ${user.age}` : ''}
                </Text>
                <Text style={styles.profileTag}>#{user.userTag}</Text>
                <Text style={styles.profileBio}>{user.bio}</Text>
                <TouchableOpacity style={styles.editButton} onPress={() => setEditModalVisible(true)}>
                    <Text style={styles.editButtonText}>Profili Düzenle</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.settingsSection}>
                <TouchableOpacity style={styles.settingItem} onPress={handleSignOutConfirm}>
                    <FeatherIcon name="log-out" size={20} color="#E53E3E" />
                    <Text style={[styles.settingText, { color: '#E53E3E' }]}>Çıkış Yap</Text>
                </TouchableOpacity>
            </View>
            <EditProfileModal visible={isEditModalVisible} onClose={() => setEditModalVisible(false)} user={user} />
        </ScrollView>
    );
};

const EditProfileModal = ({ visible, onClose, user }) => {
    const [newBio, setNewBio] = useState(user.bio || '');
    const [selectedAvatar, setSelectedAvatar] = useState(user.avatarId);

    const handleSave = async () => {
        await updateDoc(doc(db, "users", user.uid), { bio: newBio, avatarId: selectedAvatar });
        onClose();
    };

    return (
        <Modal animationType="slide" transparent visible={visible}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Profili Düzenle</Text>
                    <ScrollView horizontal style={{ marginBottom: 20 }}>
                        {avatars.map(av => (
                            <TouchableOpacity key={av.id} onPress={() => setSelectedAvatar(av.id)}>
                                <Image source={{ uri: av.uri }} style={[styles.avatarOption, selectedAvatar === av.id && styles.selectedAvatar]} />
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                    <TextInput style={styles.input} value={newBio} onChangeText={setNewBio} placeholder="Biyografi" placeholderTextColor="#aaa" multiline />
                    <TouchableOpacity style={styles.actionButton} onPress={handleSave}><Text style={styles.actionButtonText}>Kaydet</Text></TouchableOpacity>
                    <TouchableOpacity style={{ marginTop: 15 }} onPress={onClose}><Text style={{ color: '#aaa', textAlign: 'center' }}>İptal</Text></TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

// --- ANA UYGULAMA YAPISI ---
const MainAppScreen = ({ user }) => {
    const [activeTab, setActiveTab] = useState('soulmate');
    const [chatRoute, setChatRoute] = useState(null);
    
    // CUSTOM ALERT STATE
    const [alertVisible, setAlertVisible] = useState(false);
    const [alertConfig, setAlertConfig] = useState({ title: '', message: '', buttons: [] });

    // Global Alert Fonksiyonu
    const showAlert = (title, message, buttons = []) => {
        setAlertConfig({ title, message, buttons: buttons.length > 0 ? buttons : [{ text: 'Tamam' }] });
        setAlertVisible(true);
    };

    const navigateToChat = (chatId, friendName, isAnonymous) => {
        setChatRoute({ chatId, friendName, isAnonymous });
        setActiveTab('chat');
    };

    const goBack = () => { setActiveTab('soulmate'); setChatRoute(null); };

    return (
        <View style={styles.container}>
            <View style={{ flex: 1 }}>
                {activeTab === 'chat' && chatRoute ? (
                    <ChatScreen route={chatRoute} user={user} goBack={goBack} showAlert={showAlert} />
                ) : (
                    <>
                        {activeTab === 'soulmate' && <SoulmateScreen user={user} onNavigateToChat={navigateToChat} showAlert={showAlert} />}
                        {activeTab === 'messages' && <MessagesScreen user={user} onNavigateToChat={navigateToChat} />}
                        {activeTab === 'profile' && <ProfileScreen user={user} showAlert={showAlert} />}
                    </>
                )}
            </View>
            
            {/* Alt Navigasyon Barı (Chat ekranında gizle) */}
            {!(activeTab === 'chat' && chatRoute) && (
                <View style={styles.navBar}>
                    <TouchableOpacity style={styles.navButton} onPress={() => setActiveTab('soulmate')}>
                        <MaterialCommunityIcons name="ghost" size={30} color={activeTab === 'soulmate' ? '#81E6D9' : '#718096'} />
                        <Text style={activeTab === 'soulmate' ? styles.navTextActive : styles.navText}>Ruh Eşi</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.navButton} onPress={() => setActiveTab('messages')}>
                        <FeatherIcon name="message-circle" size={30} color={activeTab === 'messages' ? '#81E6D9' : '#718096'} />
                        <Text style={activeTab === 'messages' ? styles.navTextActive : styles.navText}>Sohbetler</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.navButton} onPress={() => setActiveTab('profile')}>
                        <FeatherIcon name="user" size={30} color={activeTab === 'profile' ? '#81E6D9' : '#718096'} />
                        <Text style={activeTab === 'profile' ? styles.navTextActive : styles.navText}>Profil</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Global Custom Alert */}
            <CustomAlert 
                visible={alertVisible}
                title={alertConfig.title}
                message={alertConfig.message}
                buttons={alertConfig.buttons}
                onClose={() => setAlertVisible(false)}
            />
        </View>
    );
};

const App = () => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // Auth ekranı için de alert state'i lazım çünkü MainAppScreen henüz render edilmedi
    const [authAlertVisible, setAuthAlertVisible] = useState(false);
    const [authAlertConfig, setAuthAlertConfig] = useState({ title: '', message: '', buttons: [] });
    
    const showAuthAlert = (title, message, buttons = []) => {
        setAuthAlertConfig({ title, message, buttons: buttons.length > 0 ? buttons : [{ text: 'Tamam' }] });
        setAuthAlertVisible(true);
    };

    useEffect(() => {
        mobileAds().initialize();
        const unsub = onAuthStateChanged(auth, (u) => {
            if (u) {
                const unsubDoc = onSnapshot(doc(db, "users", u.uid), (s) => {
                    setUser({ uid: u.uid, ...s.data() });
                    setLoading(false);
                });
                return () => unsubDoc();
            } else {
                setUser(null); setLoading(false);
            }
        });
        return () => unsub();
    }, []);

    if (loading) return <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#81E6D9" /></View>;

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#1a202c" />
            {user ? (
                <MainAppScreen user={user} />
            ) : (
                <>
                    <AuthScreen showAlert={showAuthAlert} />
                    <CustomAlert 
                        visible={authAlertVisible}
                        title={authAlertConfig.title}
                        message={authAlertConfig.message}
                        buttons={authAlertConfig.buttons}
                        onClose={() => setAuthAlertVisible(false)}
                    />
                </>
            )}
        </SafeAreaView>
    );
};

// --- STİLLER ---
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#1a202c' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a202c' },
    
    // Auth
    authContainer: { flex: 1, justifyContent: 'center', padding: 24 },
    authHeader: { alignItems: 'center', marginBottom: 40 },
    authTitle: { fontSize: 32, fontWeight: 'bold', color: '#e2e8f0', marginTop: 10 },
    authSubtitle: { color: '#a0aec0', fontSize: 16 },
    tabContainer: { flexDirection: 'row', backgroundColor: '#2d3748', borderRadius: 25, padding: 4, marginBottom: 20 },
    tabButton: { flex: 1, padding: 12, alignItems: 'center', borderRadius: 25 },
    activeTab: { backgroundColor: '#4a5568' },
    tabButtonText: { color: '#a0aec0', fontWeight: '600' },
    activeTabText: { color: '#fff' },
    formContainer: { width: '100%' },
    input: { backgroundColor: '#2d3748', color: '#fff', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#4a5568' },
    actionButton: { backgroundColor: '#81E6D9', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
    actionButtonText: { color: '#1a202c', fontWeight: 'bold', fontSize: 16 },

    // Soulmate
    soulmateContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    glowEffect: { shadowColor: "#81E6D9", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 20, elevation: 10 },
    pageTitle: { fontSize: 28, fontWeight: 'bold', color: '#e2e8f0', marginTop: 20 },
    soulmateSubtitle: { color: '#a0aec0', marginTop: 10, textAlign: 'center', fontSize: 16 },
    soulmateButton: { backgroundColor: '#81E6D9', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 30, marginTop: 40 },
    soulmateButtonText: { color: '#1a202c', fontWeight: 'bold', fontSize: 18 },

    // Chat
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#2d3748' },
    backButton: { padding: 5 },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' ,flex: 1, textAlign: 'center', marginRight: 30 },
    messageBubble: { padding: 12, borderRadius: 20, marginBottom: 8, maxWidth: '80%', marginHorizontal: 10 },
    sentBubble: { backgroundColor: '#81E6D9', alignSelf: 'flex-end' },
    receivedBubble: { backgroundColor: '#4a5568', alignSelf: 'flex-start' },
    messageText: { color: '#fff', fontSize: 16 },
    inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: '#2d3748' },
    inputField: { flex: 1, backgroundColor: '#1a202c', color: '#fff', borderRadius: 20, paddingHorizontal: 15, height: 45 },
    sendBtn: { width: 45, height: 45, backgroundColor: '#81E6D9', borderRadius: 22.5, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
    revealBanner: { backgroundColor: '#2b6cb0', padding: 10, flexDirection: 'row', alignItems: 'center' },
    revealAcceptBtn: { backgroundColor: '#fff', padding: 5, borderRadius: 5, marginLeft: 10 },
    typingText: { color: '#a0aec0', marginLeft: 15, marginBottom: 5, fontStyle: 'italic' },

    // Messages List
    pageContainer: { flex: 1, padding: 20 },
    noContentText: { color: '#a0aec0', textAlign: 'center', marginTop: 50 },
    chatItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2d3748', padding: 15, borderRadius: 12, marginBottom: 10 },
    chatAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#4a5568', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
    chatName: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    chatLastMsg: { color: '#a0aec0', marginTop: 4 },

    // Profile
    profileHeader: { alignItems: 'center', marginTop: 30, marginBottom: 30 },
    profileImage: { width: 100, height: 100, borderRadius: 50, marginBottom: 15 },
    profileName: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
    profileTag: { color: '#81E6D9', fontSize: 14, marginVertical: 5 },
    profileBio: { color: '#a0aec0', textAlign: 'center', marginHorizontal: 20, fontStyle: 'italic' },
    editButton: { marginTop: 15, padding: 8, backgroundColor: '#2d3748', borderRadius: 20 },
    editButtonText: { color: '#fff' },
    settingsSection: { marginTop: 20 },
    settingItem: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#2d3748', borderRadius: 10, marginBottom: 10 },
    settingText: { color: '#fff', fontSize: 16, marginLeft: 10 },

    // Nav Bar
    navBar: { flexDirection: 'row', height: 70, backgroundColor: '#1a202c', borderTopWidth: 1, borderTopColor: '#2d3748' },
    navButton: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    navText: { color: '#718096', fontSize: 12, marginTop: 4 },
    navTextActive: { color: '#81E6D9', fontSize: 12, marginTop: 4 },

    // Modal - Genel
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#1a202c', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
    modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    avatarOption: { width: 60, height: 60, borderRadius: 30, marginRight: 10, borderWidth: 2, borderColor: 'transparent' },
    selectedAvatar: { borderColor: '#81E6D9' },

    // CUSTOM ALERT STYLES
    alertOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
    alertBox: { backgroundColor: '#2d3748', width: '100%', borderRadius: 16, padding: 24, alignItems: 'center' },
    alertTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
    alertMessage: { color: '#cbd5e0', fontSize: 16, textAlign: 'center', marginBottom: 24, lineHeight: 22 },
    alertButtonContainer: { flexDirection: 'row', justifyContent: 'center', width: '100%', flexWrap: 'wrap' },
    alertButton: { paddingVertical: 12, paddingHorizontal: 24, borderRadius: 30, minWidth: 100, alignItems: 'center', marginHorizontal: 6, marginVertical: 6 },
    alertButtonConfirm: { backgroundColor: '#81E6D9' },
    alertButtonCancel: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#718096' },
    alertButtonText: { fontSize: 16, fontWeight: 'bold' },
    alertButtonTextConfirm: { color: '#1a202c' },
    alertButtonTextCancel: { color: '#a0aec0' },
});

export default App;