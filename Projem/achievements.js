/*
  ÖNEMLİ NOT:
  Bu kod, iOS'teki klavye sorununu çözmek için özel olarak düzenlenmiştir.
  ChatScreen bileşeni, KeyboardAvoidingView ve SafeAreaView'ı en doğru hiyerarşide kullanır.
  YENİ: Başarım (Achievements) sistemi entegre edilmiştir.
*/
import React, {useState, useEffect, useRef} from 'react';
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, StyleSheet,
  StatusBar, KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
  FlatList, Dimensions, Modal, ImageBackground, ScrollView, Image, Clipboard
} from 'react-native';

// Firebase SDK'leri (GÜNCELLENDİ: increment eklendi)
import { initializeApp } from "firebase/app";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut,
} from "firebase/auth";
import {
  getFirestore, collection, addDoc, onSnapshot, query,
  serverTimestamp, doc, orderBy, setDoc, getDoc, where, updateDoc, getDocs,
  writeBatch, arrayUnion, increment
} from "firebase/firestore";

// İkon kütüphaneleri
import FeatherIcon from 'react-native-vector-icons/Feather';
import AntDesignIcon from 'react-native-vector-icons/AntDesign';
import FontAwesomeIcon from 'react-native-vector-icons/FontAwesome';

// YENİ EKLENDİ: Başarım tanımlarını içe aktarıyoruz
import { ACHIEVEMENTS_LIST, getAchievementById } from './achievements.js';

// Yardımcı Fonksiyonlar ve Sabitler
const categories = [ { name: 'Duygusal', image: 'https://images.unsplash.com/photo-1508615039623-a25605d2b022?auto=format&fit=crop&w=1080&q=80' }, { name: 'Aşk', image: 'https://images.unsplash.com/photo-1563986768494-4dee2763ff3f?auto=format&fit=crop&w=1080&q=80' }, { name: 'Komik', image: 'https://images.unsplash.com/photo-1598809476196-48769542e887?auto=format&fit=crop&w=1080&q=80' }, { name: 'Motive Edici', image: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1080&q=80' }, { name: 'Felsefi', image: 'https://images.unsplash.com/photo-1484589065579-248aad0d8b13?auto=format&fit=crop&w=1080&q=80' }, { name: 'Diğer', image: 'https://images.unsplash.com/photo-1532274402911-5a39e4c4bb5?auto=format&fit=crop&w=1080&q=80' } ];
const getBackgroundImage = (categoryName) => { const category = categories.find(c => c.name === categoryName); return category ? category.image : categories.find(c => c.name === 'Diğer').image; };
const avatars = [ { id: 'av1', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Mimi&backgroundColor=b6e3f4' }, { id: 'av2', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Leo&backgroundColor=ffdfbf' }, { id: 'av3', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Loki&backgroundColor=d1d4f9' }, { id: 'av4', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Max&backgroundColor=c0aede' }, { id: 'av5', uri: 'https://api.dicebear.com/7.x/adventurer/png?seed=Gizmo&backgroundColor=ffd5dc' }, { id: 'av6', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Sheba&radius=50&backgroundColor=b6e3f4' }, { id: 'av7', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Charlie&radius=50&backgroundColor=ffdfbf' }, { id: 'av8', uri: 'https://api.dicebear.com/7.x/bottts/png?seed=Zoe&radius=50&backgroundColor=d1d4f9' }, ];
const getAvatarUri = (avatarId) => { const avatar = avatars.find(a => a.id === avatarId); return avatar ? avatar.uri : null; };
const firebaseConfig = { apiKey: "AIzaSyCePVnWVWIJZ9i-GiW2x-A4_42DJL33jlo", authDomain: "alim-520d5.firebaseapp.com", projectId: "alim-520d5", storageBucket: "alim-520d5.appspot.com", messagingSenderId: "332157759343", appId: "1:332157759343:web:e893d132656c39b964c29a", measurementId: "G-H73XD0CWEB" };
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const generateUniqueUserTag = async () => { while (true) { const tag = Math.floor(100000000000 + Math.random() * 900000000000).toString(); const q = query(collection(db, "users"), where("userTag", "==", tag)); const querySnapshot = await getDocs(q); if (querySnapshot.empty) { return tag; } } };

// YENİ EKLENDİ: Başarım Kontrol Fonksiyonu
const checkAndAwardAchievements = async (user) => {
    const userStats = user.stats || { quoteCount: 0, commentCount: 0, friendCount: 0 };
    const earnedAchievements = user.achievements || [];

    for (const achievement of ACHIEVEMENTS_LIST) {
        const isAlreadyEarned = earnedAchievements.includes(achievement.id);
        if (!isAlreadyEarned && achievement.condition(userStats)) {
            // Başarımı kazanma koşulu sağlandı ve daha önce kazanılmamış
            const userRef = doc(db, "users", user.uid);
            await updateDoc(userRef, {
                achievements: arrayUnion(achievement.id)
            });
            Alert.alert(
                '🏆 Başarım Kazanıldı! 🏆',
                `"${achievement.title}" başarımını kazandın!\n\n${achievement.description}`
            );
        }
    }
};

const AuthScreen=()=>{const[activeTab,setActiveTab]=useState('login');const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[fullName,setFullName]=useState('');const handleSignUp=async()=>{if(!email||!password||!fullName){Alert.alert('Hata','Lütfen tüm alanları doldurun.');return;}try{const userCredential=await createUserWithEmailAndPassword(auth,email,password);Alert.alert('Lütfen bekleyin','Benzersiz kimliğiniz oluşturuluyor...');const newUserTag=await generateUniqueUserTag();await setDoc(doc(db,"users",userCredential.user.uid),{fullName:fullName,email:email,bio:'',avatarId:'av1',userTag:newUserTag,friends:[],stats:{quoteCount:0,commentCount:0,friendCount:0},achievements:[],});Alert.alert('Başarılı','Hesabınız oluşturuldu!');}catch(error){let msg="Bir hata oluştu.";if(error.code==='auth/email-already-in-use')msg='Bu e-posta zaten kullanılıyor.';else if(error.code==='auth/invalid-email')msg='Geçersiz e-posta formatı.';else if(error.code==='auth/weak-password')msg='Şifre en az 6 karakter olmalıdır.';Alert.alert('Kayıt Başarısız',msg);}};const handleSignIn=()=>{if(!email||!password){Alert.alert('Hata','Lütfen e-posta ve şifrenizi girin.');return;}signInWithEmailAndPassword(auth,email,password).catch(()=>Alert.alert('Giriş Başarısız','E-posta veya şifre hatalı.'));};return(<KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={styles.keyboardView}><View style={styles.header}><Text style={styles.title}>Hoş Geldiniz</Text><Text style={styles.subtitle}>Devam etmek için giriş yapın veya hesap oluşturun.</Text></View><View style={styles.tabContainer}><TouchableOpacity style={[styles.tabButton,activeTab==='login'&&styles.activeTab]} onPress={()=>setActiveTab('login')}><Text style={[styles.tabButtonText,activeTab==='login'&&styles.activeTabText]}>Giriş Yap</Text></TouchableOpacity><TouchableOpacity style={[styles.tabButton,activeTab==='register'&&styles.activeTab]} onPress={()=>setActiveTab('register')}><Text style={[styles.tabButtonText,activeTab==='register'&&styles.activeTabText]}>Kayıt Ol</Text></TouchableOpacity></View><View style={styles.formContainer}>{activeTab==='register'&&(<View style={styles.inputContainer}><FeatherIcon name="user" size={20} color="#888" style={styles.inputIcon}/><TextInput placeholder="Ad Soyad" placeholderTextColor="#888" style={styles.input} value={fullName} onChangeText={setFullName}/></View>)}<View style={styles.inputContainer}><FeatherIcon name="mail" size={20} color="#888" style={styles.inputIcon}/><TextInput placeholder="E-posta Adresi" placeholderTextColor="#888" style={styles.input} keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail}/></View><View style={styles.inputContainer}><FeatherIcon name="lock" size={20} color="#888" style={styles.inputIcon}/><TextInput placeholder="Şifre" placeholderTextColor="#888" style={styles.input} secureTextEntry value={password} onChangeText={setPassword}/></View>{activeTab==='login'&&(<TouchableOpacity><Text style={styles.forgotPasswordText}>Şifremi Unuttum</Text></TouchableOpacity>)}<TouchableOpacity style={styles.actionButton} onPress={activeTab==='login'?handleSignIn:handleSignUp}><Text style={styles.actionButtonText}>{activeTab==='login'?'Giriş Yap':'Kayıt Ol'}</Text></TouchableOpacity></View><View style={styles.separatorContainer}><View style={styles.separatorLine}/><Text style={styles.separatorText}>VEYA</Text><View style={styles.separatorLine}/></View><View style={styles.socialContainer}><TouchableOpacity style={styles.socialButton}><AntDesignIcon name="google" size={22} color="#db4437"/><Text style={styles.socialButtonText}>Google ile Devam Et</Text></TouchableOpacity>{Platform.OS==='ios'&&(<TouchableOpacity style={styles.socialButton}><FontAwesomeIcon name="apple" size={24} color="#000"/><Text style={styles.socialButtonText}>Apple ile Devam Et</Text></TouchableOpacity>)}</View></KeyboardAvoidingView>);};
// GÜNCELLENDİ: ShareScreen istatistikleri günceller
const ShareScreen=({user,onShareSuccess})=>{const[quote,setQuote]=useState('');const[selectedCategory,setSelectedCategory]=useState(null);const[loading,setLoading]=useState(false);const handleShare=async()=>{if(quote.trim()===''){Alert.alert('Hata','Lütfen paylaşmak için bir söz girin.');return;}if(!selectedCategory){Alert.alert('Hata','Lütfen bir kategori seçin.');return;}setLoading(true);try{await addDoc(collection(db,'quotes'),{text:quote,authorFullName:user.fullName,authorId:user.uid,category:selectedCategory,createdAt:serverTimestamp()});const userRef=doc(db,"users",user.uid);await updateDoc(userRef,{'stats.quoteCount':increment(1)});setQuote('');setSelectedCategory(null);Alert.alert('Başarılı','Sözünüz paylaşıldı!');onShareSuccess();}catch(error){Alert.alert('Hata','Paylaşım sırasında bir sorun oluştu.');}finally{setLoading(false);}};return(<View style={styles.pageContainer}><Text style={styles.pageTitle}>Bir Söz Paylaş</Text><View style={styles.shareInputContainer}><TextInput placeholder="Aklınızdan geçenleri yazın..." placeholderTextColor="#a0aec0" style={styles.shareInput} multiline value={quote} onChangeText={setQuote}/></View><Text style={styles.categoryTitle}>Kategori Seçin</Text><View style={styles.categoryContainer}>{categories.map(cat=>(<TouchableOpacity key={cat.name} style={[styles.categoryButton,selectedCategory===cat.name&&styles.categoryButtonSelected]} onPress={()=>setSelectedCategory(cat.name)}><Text style={[styles.categoryButtonText,selectedCategory===cat.name&&styles.categoryButtonTextSelected]}>{cat.name}</Text></TouchableOpacity>))}</View><TouchableOpacity style={styles.actionButton} onPress={handleShare} disabled={loading}>{loading?<ActivityIndicator color="#fff"/>:<Text style={styles.actionButtonText}>Paylaş</Text>}</TouchableOpacity></View>);};
const FeedScreen=({user,navigateToQuote,onNavigationComplete})=>{const[quotes,setQuotes]=useState([]);const[loading,setLoading]=useState(true);const flatListRef=useRef(null);useEffect(()=>{const q=query(collection(db,'quotes'),orderBy('createdAt','desc'));const unsubscribe=onSnapshot(q,(snapshot)=>{const quotesData=snapshot.docs.map(doc=>({id:doc.id,...doc.data()}));setQuotes(quotesData);setLoading(false);});return()=>unsubscribe();},[]);useEffect(()=>{if(navigateToQuote&&quotes.length>0&&flatListRef.current){const index=quotes.findIndex(q=>q.id===navigateToQuote);if(index!==-1){setTimeout(()=>{flatListRef.current.scrollToIndex({index,animated:false});onNavigationComplete();},100);}else{onNavigationComplete();}}},[navigateToQuote,quotes]);if(loading){return<View style={styles.loadingContainer}><ActivityIndicator size="large" color="#e2e8f0"/></View>;}return(<FlatList ref={flatListRef} data={quotes} renderItem={({item})=><QuoteCard item={item} user={user}/>} keyExtractor={item=>item.id} pagingEnabled showsVerticalScrollIndicator={false} decelerationRate="fast" snapToAlignment="start" snapToInterval={Dimensions.get('window').height} disableIntervalMomentum={true} getItemLayout={(data,index)=>({length:Dimensions.get('window').height,offset:Dimensions.get('window').height*index,index})} ListFooterComponent={quotes.length>0&&!loading?(<View style={styles.feedEndContainer}><FeatherIcon name="anchor" size={32} color="#718096"/><Text style={styles.feedEndText}>Akışın sonu</Text></View>):null}/>);};
const EditProfileModal=({visible,onClose,user})=>{const[newBio,setNewBio]=useState(user.bio||'');const[selectedAvatar,setSelectedAvatar]=useState(user.avatarId);const[saving,setSaving]=useState(false);useEffect(()=>{setNewBio(user.bio||'');setSelectedAvatar(user.avatarId);},[user]);const handleSave=async()=>{if(saving)return;setSaving(true);try{const userDocRef=doc(db,"users",user.uid);await updateDoc(userDocRef,{bio:newBio.trim(),avatarId:selectedAvatar});Alert.alert('Başarılı','Profiliniz güncellendi.');onClose();}catch(error){console.error("Profil güncelleme hatası: ",error);Alert.alert('Hata','Profil güncellenirken bir sorun oluştu.');}finally{setSaving(false);}};return(<Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}><View style={styles.modalOverlay}><View style={styles.editModalContent}><Text style={styles.modalTitle}>Profili Düzenle</Text><Text style={styles.editSectionTitle}>Avatar Seç</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatarSelectionContainer}>{avatars.map(avatar=>(<TouchableOpacity key={avatar.id} onPress={()=>setSelectedAvatar(avatar.id)}><Image source={{uri:avatar.uri}} style={[styles.avatarOption,selectedAvatar===avatar.id&&styles.avatarOptionSelected]}/></TouchableOpacity>))}</ScrollView><Text style={styles.editSectionTitle}>Hakkında</Text><TextInput style={styles.bioInput} placeholder="Kendinizden bahsedin veya bir motto girin..." placeholderTextColor="#a0aec0" multiline value={newBio} onChangeText={setNewBio} maxLength={150}/><TouchableOpacity style={styles.actionButton} onPress={handleSave} disabled={saving}>{saving?<ActivityIndicator color="#fff"/>:<Text style={styles.actionButtonText}>Kaydet</Text>}</TouchableOpacity><TouchableOpacity style={{marginTop:15}} onPress={onClose}><Text style={{textAlign:'center',color:'#a0aec0',fontSize:16}}>İptal</Text></TouchableOpacity></View></View></Modal>);};
// YENİ EKLENDİ: Başarımlar Modalı
const AchievementsModal = ({ visible, onClose, userAchievements = [] }) => {
    return (
        <Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}>
            <View style={styles.modalOverlay}>
                <View style={styles.achievementsModalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.commentsTitle}>Başarımlar</Text>
                        <TouchableOpacity onPress={onClose}>
                            <FeatherIcon name="x" size={28} color="#4a5568" />
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={ACHIEVEMENTS_LIST}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => {
                            const isEarned = userAchievements.includes(item.id);
                            return (
                                <View style={[styles.achievementItem, !isEarned && styles.achievementItemLocked]}>
                                    <View style={[styles.achievementIconContainer, isEarned ? styles.achievementIconContainerEarned : {}]}>
                                        <FeatherIcon name={item.icon} size={28} color={isEarned ? '#fff' : '#4a5568'} />
                                    </View>
                                    <View style={styles.achievementTextContainer}>
                                        <Text style={[styles.achievementTitle, !isEarned && styles.achievementTitleLocked]}>{item.title}</Text>
                                        <Text style={styles.achievementDescription}>{item.description}</Text>
                                    </View>
                                </View>
                            );
                        }}
                    />
                </View>
            </View>
        </Modal>
    );
};
// GÜNCELLENDİ: ProfileScreen artık başarımları gösteriyor
const ProfileScreen=({user,onNavigate})=>{const[myQuotes,setMyQuotes]=useState([]);const[myComments,setMyComments]=useState([]);const[loading,setLoading]=useState(true);const[isEditModalVisible,setEditModalVisible]=useState(false);const[isAchievementsModalVisible,setAchievementsModalVisible]=useState(false);useEffect(()=>{const fetchProfileData=()=>{setLoading(true);const quotesQuery=query(collection(db,'quotes'),where('authorId','==',user.uid),orderBy('createdAt','desc'));const quotesUnsubscribe=onSnapshot(quotesQuery,(snapshot)=>{setMyQuotes(snapshot.docs.map(doc=>({id:doc.id,...doc.data()})));});const commentsQuery=query(collection(db,'allComments'),where('authorId','==',user.uid),orderBy('createdAt','desc'));const commentsUnsubscribe=onSnapshot(commentsQuery,(snapshot)=>{setMyComments(snapshot.docs.map(doc=>({id:doc.id,...doc.data()})));});setLoading(false);return()=>{quotesUnsubscribe();commentsUnsubscribe();};};if(user?.uid){fetchProfileData();}},[user]);const handleCopyTag=()=>{if(user.userTag){Clipboard.setString(user.userTag);Alert.alert('Kopyalandı!',`Kullanıcı kimliğiniz (${user.userTag}) panoya kopyalandı.`);}};return(<ScrollView style={styles.pageContainer}><View style={styles.profileHeader}>{user.avatarId?<Image source={{uri:getAvatarUri(user.avatarId)}} style={styles.profileAvatarImage}/>:<View style={styles.profileAvatar}><Text style={styles.profileAvatarText}>{user.fullName?user.fullName.charAt(0):'?'}</Text></View>}<Text style={styles.profileName}>{user.fullName}</Text>{user.userTag&&(<View style={styles.userTagContainer}><Text style={styles.userTagText}>#{user.userTag}</Text><TouchableOpacity onPress={handleCopyTag}><FeatherIcon name="copy" size={18} color="#a0aec0" style={styles.copyIcon}/></TouchableOpacity></View>)}{user.bio?<Text style={styles.profileBio}>"{user.bio}"</Text>:null}<View style={styles.profileActionsContainer}><TouchableOpacity style={styles.editProfileButton} onPress={()=>setEditModalVisible(true)}><FeatherIcon name="edit-2" size={16} color="#e2e8f0"/><Text style={styles.editProfileButtonText}>Düzenle</Text></TouchableOpacity><TouchableOpacity style={styles.achievementsButton} onPress={()=>setAchievementsModalVisible(true)}><FeatherIcon name="award" size={16} color="#e2e8f0"/><Text style={styles.editProfileButtonText}>Başarımlar ({user.achievements?.length || 0})</Text></TouchableOpacity></View></View><View style={styles.profileSection}><Text style={styles.profileSectionTitle}>Paylaştığım Sözler ({myQuotes.length})</Text>{loading?<ActivityIndicator color="#e2e8f0"/>:myQuotes.map(quote=>(<TouchableOpacity key={quote.id} onPress={()=>onNavigate(quote.id)}><View style={styles.profileQuoteItem}><Text style={styles.profileQuoteText}>"{quote.text}"</Text><Text style={styles.profileQuoteCategory}>{quote.category}</Text></View></TouchableOpacity>))}</View><View style={styles.profileSection}><Text style={styles.profileSectionTitle}>Yaptığım Yorumlar ({myComments.length})</Text>{loading?<ActivityIndicator color="#e2e8f0"/>:myComments.map(comment=>(<TouchableOpacity key={comment.id} onPress={()=>onNavigate(comment.quoteId)}><View style={styles.profileCommentItem}><Text style={styles.profileCommentText}>"{comment.text}"</Text><Text style={styles.profileCommentContext}>- {comment.quoteText.substring(0,30)}... sözüne</Text></View></TouchableOpacity>))}</View><EditProfileModal visible={isEditModalVisible} onClose={()=>setEditModalVisible(false)} user={user}/><AchievementsModal visible={isAchievementsModalVisible} onClose={()=>setAchievementsModalVisible(false)} userAchievements={user.achievements}/></ScrollView>);};
const CommentItem=({comment,quoteId,onReplyPress})=>{const[replies,setReplies]=useState([]);useEffect(()=>{const repliesQuery=query(collection(db,`quotes/${quoteId}/comments/${comment.id}/replies`),orderBy('createdAt','asc'));const unsubscribe=onSnapshot(repliesQuery,(snapshot)=>{setReplies(snapshot.docs.map(doc=>({id:doc.id,...doc.data()})));});return unsubscribe;},[quoteId,comment.id]);return(<View style={styles.commentWrapper}><View style={styles.commentContainer}><View style={styles.commentContent}><Text style={styles.commentAuthor}>{comment.authorFullName||'Kullanıcı'}:</Text><Text style={styles.commentText}>{comment.text}</Text></View><TouchableOpacity onPress={()=>onReplyPress(comment.id,comment.authorFullName)}><Text style={styles.replyButtonText}>Yanıtla</Text></TouchableOpacity></View>{replies.length>0&&(<View style={styles.repliesContainer}>{replies.map(reply=>(<View key={reply.id} style={styles.replyContainer}><Text style={styles.commentAuthor}>{reply.authorFullName||'Kullanıcı'}:</Text><Text style={styles.commentText}>{reply.text}</Text></View>))}</View>)}</View>);};
// GÜNCELLENDİ: QuoteCard istatistikleri günceller
const QuoteCard=({item,user})=>{const[comments,setComments]=useState([]);const[newComment,setNewComment]=useState('');const[commentsVisible,setCommentsVisible]=useState(false);const[replyingTo,setReplyingTo]=useState(null);useEffect(()=>{if(!item.id)return;const commentsQuery=query(collection(db,`quotes/${item.id}/comments`),orderBy('createdAt','asc'));const unsubscribe=onSnapshot(commentsQuery,(snapshot)=>{setComments(snapshot.docs.map(doc=>({id:doc.id,...doc.data()})));});return unsubscribe;},[item.id]);const handleAddComment=async()=>{if(newComment.trim()==='')return;const commentData={text:newComment,authorFullName:user.fullName,authorId:user.uid,createdAt:serverTimestamp()};let commentPath;if(replyingTo){commentPath=collection(db,`quotes/${item.id}/comments/${replyingTo.id}/replies`);}else{commentPath=collection(db,`quotes/${item.id}/comments`);}await addDoc(commentPath,commentData);await addDoc(collection(db,"allComments"),{...commentData,quoteId:item.id,quoteText:item.text});const userRef=doc(db,"users",user.uid);await updateDoc(userRef,{'stats.commentCount':increment(1)});setNewComment('');setReplyingTo(null);};return(<View style={styles.quoteCardPage}><View style={styles.quoteCardContainer}><ImageBackground source={{uri:getBackgroundImage(item.category)}} style={{flex:1}} resizeMode="cover"><View style={styles.quoteCardOverlay}><View style={styles.quoteContent}><Text style={styles.quoteText}>{item.text}</Text><Text style={styles.quoteAuthor}>- {item.authorFullName||'Bir Kullanıcı'}</Text></View><View style={styles.quoteActions}><TouchableOpacity style={styles.showCommentsButton} onPress={()=>setCommentsVisible(true)}><FeatherIcon name="message-square" size={24} color="#2d3748"/><Text style={styles.showCommentsButtonText}>Yorumları Göster ({comments.length})</Text></TouchableOpacity></View></View></ImageBackground></View><Modal animationType="slide" transparent={true} visible={commentsVisible} onRequestClose={()=>{setCommentsVisible(false);setReplyingTo(null);}}><View style={styles.modalOverlay}><View style={styles.modalContent}><View style={styles.modalHeader}><Text style={styles.commentsTitle}>Yorumlar</Text><TouchableOpacity onPress={()=>{setCommentsVisible(false);setReplyingTo(null);}}><FeatherIcon name="x" size={28} color="#4a5568"/></TouchableOpacity></View><FlatList data={comments} keyExtractor={(comment)=>comment.id} renderItem={({item:comment})=>(<CommentItem comment={comment} quoteId={item.id} onReplyPress={(commentId,authorFullName)=>setReplyingTo({id:commentId,authorFullName})}/>)} style={{flex:1}}/><KeyboardAvoidingView behavior={Platform.OS==="ios"?"padding":"height"}><View>{replyingTo&&(<View style={styles.replyingToContainer}><Text style={styles.replyingToText}>{replyingTo.authorFullName} kullanıcısına yanıt veriliyor...</Text><TouchableOpacity onPress={()=>setReplyingTo(null)}><FeatherIcon name="x" size={18} color="#a0aec0"/></TouchableOpacity></View>)}<View style={styles.commentInputContainer}><TextInput placeholder={replyingTo?"Yanıtınızı yazın...":"Yorum ekle..."} placeholderTextColor="#a0aec0" style={styles.commentInput} value={newComment} onChangeText={setNewComment}/><TouchableOpacity onPress={handleAddComment} style={styles.commentButton}><FeatherIcon name="send" size={20} color="#fff"/></TouchableOpacity></View></View></KeyboardAvoidingView></View></View></Modal></View>);};
const AddFriendModal = ({ visible, onClose, currentUser }) => {const [tag, setTag] = useState('');const [loading, setLoading] = useState(false);const [feedback, setFeedback] = useState('');const handleSendRequest = async () => {if (tag.trim() === '' || loading) return;setLoading(true);setFeedback('');if(tag === currentUser.userTag) {setFeedback('Kendinize istek gönderemezsiniz.');setLoading(false);return;}try {const usersRef = collection(db, "users");const q = query(usersRef, where("userTag", "==", tag.trim()));const querySnapshot = await getDocs(q);if (querySnapshot.empty) {setFeedback('Bu kimliğe sahip bir kullanıcı bulunamadı.');} else {const targetUserDoc = querySnapshot.docs[0];const targetUserId = targetUserDoc.id;if(currentUser.friends && currentUser.friends.includes(targetUserId)){setFeedback('Bu kullanıcı zaten arkadaşınız.');setLoading(false);return;}const requestsRef = collection(db, "friend_requests");const q1 = query(requestsRef, where("senderId", "==", currentUser.uid), where("receiverId", "==", targetUserId));const q2 = query(requestsRef, where("senderId", "==", targetUserId), where("receiverId", "==", currentUser.uid));const [sentSnapshot, receivedSnapshot] = await Promise.all([getDocs(q1), getDocs(q2)]);if(!sentSnapshot.empty || !receivedSnapshot.empty){setFeedback('Bu kullanıcı ile aranızda zaten bir istek mevcut.');setLoading(false);return;}await addDoc(requestsRef, {senderId: currentUser.uid,senderTag: currentUser.userTag,senderName: currentUser.fullName,senderAvatar: currentUser.avatarId,receiverId: targetUserId,status: 'pending',createdAt: serverTimestamp()});setFeedback('Arkadaşlık isteği gönderildi!');setTag('');}} catch (error) {console.error(error);setFeedback('Bir hata oluştu. Lütfen tekrar deneyin.');} finally {setLoading(false);}};return (<Modal animationType="slide" transparent={true} visible={visible} onRequestClose={onClose}><View style={styles.modalOverlay}><View style={styles.editModalContent}><Text style={styles.modalTitle}>Arkadaş Ekle</Text><TextInput style={styles.bioInput} placeholder="Kullanıcı Kimliğini Girin (# olmadan)" placeholderTextColor="#a0aec0" keyboardType="numeric" value={tag} onChangeText={setTag}/>{feedback ? <Text style={styles.feedbackText}>{feedback}</Text> : null}<TouchableOpacity style={styles.actionButton} onPress={handleSendRequest} disabled={loading}>{loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.actionButtonText}>İstek Gönder</Text>}</TouchableOpacity><TouchableOpacity style={{marginTop: 15}} onPress={() => {setFeedback(''); onClose();}}><Text style={{textAlign: 'center', color: '#a0aec0', fontSize: 16}}>Kapat</Text></TouchableOpacity></View></View></Modal>);};
const ChatScreen = ({ route, user }) => { const { chatId } = route; const [messages, setMessages] = useState([]); const [inputText, setInputText] = useState(''); useEffect(() => { const messagesRef = collection(db, `chats/${chatId}/messages`); const q = query(messagesRef, orderBy('createdAt', 'desc')); const unsubscribe = onSnapshot(q, (snapshot) => { const allMessages = snapshot.docs.map(doc => { const data = doc.data(); return { _id: doc.id, text: data.text, createdAt: data.createdAt ? data.createdAt.toDate() : new Date(), user: data.user, }; }); setMessages(allMessages); }); return () => unsubscribe(); }, [chatId]); const handleSend = async () => { if (inputText.trim() === '') return; const text = inputText; setInputText(''); const messagesRef = collection(db, `chats/${chatId}/messages`); await addDoc(messagesRef, { text, createdAt: serverTimestamp(), user: { _id: user.uid, name: user.fullName } }); const chatRef = doc(db, 'chats', chatId); await updateDoc(chatRef, { lastMessage: { text, createdAt: serverTimestamp(), senderId: user.uid } }); }; const renderMessageItem = ({ item }) => { const isMyMessage = item.user._id === user.uid; return ( <View style={[styles.messageBubble, isMyMessage ? styles.sentBubble : styles.receivedBubble]}> <Text style={styles.messageText}>{item.text}</Text> </View> ); }; return ( <SafeAreaView style={styles.chatScreenContainer}> <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={Platform.OS === "ios" ? 105: 0} > <FlatList data={messages} renderItem={renderMessageItem} keyExtractor={item => item._id} inverted style={styles.messageList} contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 10 }} /> <View style={styles.chatInputContainer}> <TextInput style={styles.chatTextInput} placeholder="Mesajınızı yazın..." placeholderTextColor="#a0aec0" value={inputText} onChangeText={setInputText} /> <TouchableOpacity style={styles.sendButton} onPress={handleSend}> <FeatherIcon name="send" size={20} color="#fff" /> </TouchableOpacity> </View> </KeyboardAvoidingView> </SafeAreaView> ); };
// GÜNCELLENDİ: MessagesScreen istatistikleri günceller
const MessagesScreen = ({ user, onNavigateToChat }) => {
    const [requests, setRequests] = useState([]);
    const [chats, setChats] = useState([]);
    const [addFriendModalVisible, setAddFriendModalVisible] = useState(false);
    
    useEffect(() => {
        const requestsRef = collection(db, "friend_requests");
        const q = query(requestsRef, where("receiverId", "==", user.uid), where("status", "==", "pending"));
        const unsubscribeRequests = onSnapshot(q, (snapshot) => {
            setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        });

        const chatsRef = collection(db, "chats");
        const qChats = query(chatsRef, where("users", "array-contains", user.uid));
        const unsubscribeChats = onSnapshot(qChats, async (snapshot) => {
            const chatPromises = snapshot.docs.map(async (docSnap) => {
                const chatData = docSnap.data();
                const friendId = chatData.users.find(id => id !== user.uid);
                if (!friendId) return null;
                const userDoc = await getDoc(doc(db, 'users', friendId));
                return {
                    id: docSnap.id,
                    ...chatData,
                    friendInfo: userDoc.data()
                };
            });
            const allChats = (await Promise.all(chatPromises)).filter(Boolean);
            setChats(allChats);
        });

        return () => {
            unsubscribeRequests();
            unsubscribeChats();
        };
    }, [user.uid]);

    const handleAcceptRequest = async (request) => {
        const batch = writeBatch(db);
        const requestRef = doc(db, "friend_requests", request.id);
        batch.update(requestRef, { status: "accepted" });

        const senderRef = doc(db, "users", request.senderId);
        batch.update(senderRef, { friends: arrayUnion(user.uid), 'stats.friendCount': increment(1) });
        
        const receiverRef = doc(db, "users", user.uid);
        batch.update(receiverRef, { friends: arrayUnion(request.senderId), 'stats.friendCount': increment(1) });
        
        const chatId = [user.uid, request.senderId].sort().join('_');
        const chatRef = doc(db, 'chats', chatId);
        batch.set(chatRef, {
            users: [user.uid, request.senderId],
            lastMessage: { text: 'Artık arkadaşsınız!', createdAt: serverTimestamp(), senderId: null }
        }, { merge: true });
        await batch.commit();
    };

    const handleDeclineRequest = async (requestId) => {
        const requestRef = doc(db, "friend_requests", requestId);
        await updateDoc(requestRef, { status: "declined" });
    };

    return (
        <View style={styles.pageContainer}>
             <ScrollView>
                {requests.length > 0 && (
                     <View style={styles.requestsContainer}>
                        <Text style={styles.profileSectionTitle}>Arkadaşlık İstekleri ({requests.length})</Text>
                        {requests.map(req => (
                            <View key={req.id} style={styles.requestItem}>
                                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                                    <Image source={{uri: getAvatarUri(req.senderAvatar)}} style={styles.chatAvatar} />
                                    <Text style={styles.requestName}>{req.senderName} #{req.senderTag}</Text>
                                </View>
                                <View style={styles.requestButtons}>
                                    <TouchableOpacity onPress={() => handleAcceptRequest(req)} style={[styles.requestButton, styles.acceptButton]}><FeatherIcon name="check" size={20} color="#fff" /></TouchableOpacity>
                                    <TouchableOpacity onPress={() => handleDeclineRequest(req.id)} style={[styles.requestButton, styles.declineButton]}><FeatherIcon name="x" size={20} color="#fff" /></TouchableOpacity>
                                </View>
                            </View>
                        ))}
                    </View>
                )}
                <View style={styles.chatsContainer}>
                    <Text style={styles.profileSectionTitle}>Sohbetler</Text>
                    {chats.length === 0 ? (
                        <Text style={styles.noRequestsText}>Henüz bir sohbetiniz yok.</Text>
                    ) : (
                        chats.map(chat => (
                             <TouchableOpacity key={chat.id} onPress={() => onNavigateToChat(chat.id, chat.friendInfo.fullName)}>
                                <View style={styles.chatItem}>
                                     <Image source={{uri: getAvatarUri(chat.friendInfo.avatarId)}} style={styles.chatAvatar} />
                                     <View style={styles.chatTextContainer}>
                                        <Text style={styles.chatName}>{chat.friendInfo.fullName}</Text>
                                        <Text style={styles.chatLastMessage}>{chat.lastMessage.text}</Text>
                                     </View>
                                </View>
                             </TouchableOpacity>
                        ))
                    )}
                </View>
             </ScrollView>
            <TouchableOpacity style={styles.addFriendButton} onPress={() => setAddFriendModalVisible(true)}>
                <FeatherIcon name="user-plus" size={28} color="#fff" />
            </TouchableOpacity>
            <AddFriendModal visible={addFriendModalVisible} onClose={() => setAddFriendModalVisible(false)} currentUser={user} />
        </View>
    );
};

const MainAppScreen = ({ user }) => { const [activeScreen, setActiveScreen] = useState('feed'); const [navigateToQuote, setNavigateToQuote] = useState(null); const [chatRoute, setChatRoute] = useState(null); const handleSignOut = () => { signOut(auth).catch(error => Alert.alert('Hata', 'Çıkış yapılamadı.')); }; const handleNavigate = (quoteId) => { setNavigateToQuote(quoteId); setActiveScreen('feed'); }; const handleNavigateToChat = (chatId, friendName) => { setChatRoute({ chatId, friendName }); setActiveScreen('chat'); }; const goBack = () => { if(activeScreen === 'chat'){ setActiveScreen('messages'); setChatRoute(null); }}; const renderScreen = () => { if(activeScreen === 'chat' && chatRoute){ return <ChatScreen route={chatRoute} user={user} />; } switch (activeScreen) { case 'feed': return <FeedScreen user={user} navigateToQuote={navigateToQuote} onNavigationComplete={() => setNavigateToQuote(null)} />; case 'share': return <ShareScreen user={user} onShareSuccess={() => setActiveScreen('feed')} />; case 'messages': return <MessagesScreen user={user} onNavigateToChat={handleNavigateToChat} />; case 'profile': return <ProfileScreen user={user} onNavigate={handleNavigate} />; default: return <FeedScreen user={user} />; } }; return ( <View style={{ flex: 1, backgroundColor: '#1a202c' }}> <View style={styles.mainHeader}> {activeScreen === 'chat' && ( <TouchableOpacity onPress={goBack} style={styles.backButton}> <FeatherIcon name="chevron-left" size={28} color="#e2e8f0" /> </TouchableOpacity> )} <Text style={styles.mainHeaderText}> {activeScreen === 'feed' ? 'Söz Akışı' : activeScreen === 'share' ? 'Paylaş' : activeScreen === 'profile' ? 'Profil' : activeScreen === 'messages' ? 'Mesajlar' : activeScreen === 'chat' ? chatRoute.friendName : ''} </Text> {activeScreen !== 'chat' ? ( <TouchableOpacity onPress={handleSignOut}><FeatherIcon name="log-out" size={26} color="#e2e8f0" /></TouchableOpacity> ) : <View style={{width: 26}} />} </View> <View style={{ flex: 1 }}>{renderScreen()}</View> {activeScreen !== 'chat' && ( <View style={styles.navBar}> <TouchableOpacity style={styles.navButton} onPress={() => setActiveScreen('feed')}><FeatherIcon name="home" size={26} color={activeScreen === 'feed' ? '#FFFFFF' : '#718096'} /><Text style={[styles.navText, activeScreen === 'feed' && styles.navTextActive]}>Ana Sayfa</Text></TouchableOpacity> <TouchableOpacity style={styles.navButton} onPress={() => setActiveScreen('share')}><FeatherIcon name="plus-square" size={26} color={activeScreen === 'share' ? '#FFFFFF' : '#718096'} /><Text style={[styles.navText, activeScreen === 'share' && styles.navTextActive]}>Paylaş</Text></TouchableOpacity> <TouchableOpacity style={styles.navButton} onPress={() => setActiveScreen('messages')}><FeatherIcon name="message-circle" size={26} color={activeScreen === 'messages' ? '#FFFFFF' : '#718096'} /><Text style={[styles.navText, activeScreen === 'messages' && styles.navTextActive]}>Mesajlar</Text></TouchableOpacity> <TouchableOpacity style={styles.navButton} onPress={() => setActiveScreen('profile')}><FeatherIcon name="user" size={26} color={activeScreen === 'profile' ? '#FFFFFF' : '#718096'} /><Text style={[styles.navText, activeScreen === 'profile' && styles.navTextActive]}>Profil</Text></TouchableOpacity> </View> )} </View> ); };

// GÜNCELLENDİ: App bileşeni artık başarım kontrollerini yapıyor
const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (currentUser) {
            const userDocRef = doc(db, "users", currentUser.uid);
            const unsubDoc = onSnapshot(userDocRef, (docSnap) => {
                if (docSnap.exists()) {
                    const userData = { uid: currentUser.uid, ...docSnap.data() };
                    setUser(userData);
                    // Kullanıcı verisi her güncellendiğinde başarım kontrolü yap
                    checkAndAwardAchievements(userData);
                } else {
                    // Bu durum normalde handleSignUp sonrası olmamalı, bir yedek olarak duruyor
                    const defaultUserData = { uid: currentUser.uid, email: currentUser.email, fullName: currentUser.email.split('@')[0], bio: '', avatarId: 'av1', userTag: null, friends:[], stats: { quoteCount: 0, commentCount: 0, friendCount: 0 }, achievements: [] };
                    setUser(defaultUserData);
                }
                setLoading(false);
            });
            return () => unsubDoc(); 
        } else {
            setUser(null);
            setLoading(false);
        }
    });
    return () => unsubscribe();
  }, []);

  if (loading) { return (<View style={styles.loadingContainer}><ActivityIndicator size="large" color="#e2e8f0" /></View>); }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a202c" />
      {user ? <MainAppScreen user={user} /> : <AuthScreen />}
    </SafeAreaView>
  );
};


const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a202c' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a202c' },
  keyboardView: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, backgroundColor: '#f0f2f5' },
  header: { marginBottom: 32, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '600', color: '#4a5568', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#718096', textAlign: 'center' },
  tabContainer: { flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 50, padding: 4, marginBottom: 24 },
  tabButton: { flex: 1, paddingVertical: 12, borderRadius: 50, alignItems: 'center' },
  activeTab: { backgroundColor: '#fff', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  tabButtonText: { fontSize: 16, fontWeight: '600', color: '#4a5568' },
  activeTabText: { color: '#2d3748' },
  formContainer: { width: '100%' },
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, marginBottom: 16, paddingHorizontal: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, height: 55, fontSize: 16, color: '#1a202c' },
  forgotPasswordText: { textAlign: 'right', color: '#4a5568', fontWeight: '600', marginBottom: 20, fontSize: 14 },
  actionButton: { backgroundColor: '#2d3748', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  actionButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  separatorContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 32 },
  separatorLine: { flex: 1, height: 1, backgroundColor: '#cbd5e0' },
  separatorText: { marginHorizontal: 16, color: '#a0aec0', fontWeight: '600' },
  socialContainer: { width: '100%' },
  socialButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 },
  socialButtonText: { marginLeft: 12, fontSize: 16, fontWeight: '600', color: '#2d3748' },
  mainHeader: { backgroundColor: '#1a202c', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 24, borderBottomWidth: 0, minHeight: 50 },
  mainHeaderText: { flex: 1, textAlign: 'center', fontSize: 24, fontWeight: '300', color: '#e2e8f0', letterSpacing: 1 },
  backButton: { position: 'absolute', left: 24, zIndex: 1, top: 12 },
  navBar: { backgroundColor: '#1a202c', flexDirection: 'row', height: 70, borderTopWidth: 0 },
  navButton: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  navText: { fontSize: 12, color: '#718096', marginTop: 4 },
  navTextActive: { color: '#FFFFFF' },
  pageContainer: { flex: 1, padding: 24, backgroundColor: '#1a202c' },
  pageTitle: { fontSize: 28, fontWeight: 'bold', color: '#e2e8f0', marginBottom: 24 },
  shareInputContainer: { backgroundColor: '#2d3748', borderRadius: 12, padding: 16, minHeight: 150, borderWidth: 1, borderColor: '#4a5568' },
  shareInput: { fontSize: 16, color: '#e2e8f0', flex: 1, textAlignVertical: 'top' },
  categoryTitle: { fontSize: 18, fontWeight: '600', color: '#a0aec0', marginTop: 24, marginBottom: 12 },
  categoryContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 24},
  categoryButton: { backgroundColor: '#2d3748', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: '#4a5568', marginBottom: 10 },
  categoryButtonSelected: { backgroundColor: '#e2e8f0', borderColor: '#e2e8f0' },
  categoryButtonText: { color: '#a0aec0', fontWeight: '600' },
  categoryButtonTextSelected: { color: '#1a202c' },
  profileHeader: { alignItems: 'center', marginBottom: 32 },
  profileAvatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#4a5568', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  profileAvatarText: { color: '#e2e8f0', fontSize: 48, fontWeight: 'bold' },
  profileName: { fontSize: 24, fontWeight: 'bold', color: '#e2e8f0', marginBottom: 4 },
  profileSection: { marginBottom: 32 },
  profileSectionTitle: { fontSize: 20, fontWeight: '600', color: '#e2e8f0', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#4a5568', paddingBottom: 8 },
  profileQuoteItem: { backgroundColor: '#2d3748', padding: 16, borderRadius: 12, marginBottom: 12 },
  profileQuoteText: { color: '#e2e8f0', fontSize: 16, fontStyle: 'italic' },
  profileQuoteCategory: { color: '#a0aec0', fontSize: 12, marginTop: 8, textAlign: 'right' },
  profileCommentItem: { backgroundColor: '#2d3748', padding: 16, borderRadius: 12, marginBottom: 12 },
  profileCommentText: { color: '#e2e8f0', fontSize: 16 },
  profileCommentContext: { color: '#a0aec0', fontSize: 12, marginTop: 8, fontStyle: 'italic' },
  profileAvatarImage: { width: 100, height: 100, borderRadius: 50, marginBottom: 16, backgroundColor: '#4a5568' },
  profileBio: { fontSize: 16, color: '#E2E8F0', fontStyle: 'italic', textAlign: 'center', marginTop: 16, paddingHorizontal: 16 },
  // YENİ EKLENDİ: Butonları yan yana getirmek için
  profileActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  editProfileButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2d3748', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, marginHorizontal: 5 },
  editProfileButtonText: { color: '#e2e8f0', marginLeft: 8, fontWeight: '600' },
  // YENİ EKLENDİ: Başarımlar Butonu Stili
  achievementsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2d3748',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginHorizontal: 5,
  },
  userTagContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2d3748', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, marginTop: 12 },
  userTagText: { color: '#e2e8f0', fontSize: 14, fontWeight: 'bold', letterSpacing: 1 },
  copyIcon: { marginLeft: 10 },
  quoteCardPage: { width: Dimensions.get('window').width, height: Dimensions.get('window').height, padding: 16, justifyContent: 'center', alignItems: 'center' },
  quoteCardContainer: { width: '100%', height: '100%', borderRadius: 40, overflow: 'hidden' },
  quoteCardOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', padding: 24, justifyContent: 'space-between' },
  quoteContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  quoteText: { fontSize: 30, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginBottom: 16, textShadowColor: 'rgba(0, 0, 0, 0.75)', textShadowOffset: {width: -1, height: 1}, textShadowRadius: 10 },
  quoteAuthor: { fontSize: 18, color: '#E2E8F0', fontStyle: 'italic', textShadowColor: 'rgba(0, 0, 0, 0.75)', textShadowOffset: {width: -1, height: 1}, textShadowRadius: 5 },
  quoteActions: { paddingBottom: 265, alignItems: 'center' },
  showCommentsButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.9)', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 30, elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  showCommentsButtonText: { marginLeft: 8, fontSize: 16, fontWeight: '600', color: '#2d3748' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.7)' },
  modalContent: { height: '75%', backgroundColor: '#f0f2f5', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 16, marginBottom: 16 },
  commentsTitle: { fontSize: 20, fontWeight: 'bold', color: '#1a202c' },
  commentWrapper: { marginBottom: 8 },
  commentContainer: { backgroundColor: '#fff', borderRadius: 8, padding: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  commentContent: { flex: 1 },
  commentAuthor: { fontWeight: 'bold', color: '#2d3748', marginBottom: 2 },
  commentText: { color: '#4a5568' },
  replyButtonText: { color: '#4a5568', fontWeight: '600', fontSize: 12, marginLeft: 10 },
  repliesContainer: { marginLeft: 20, borderLeftWidth: 2, borderLeftColor: '#e2e8f0', marginTop: 8, paddingTop: 8, paddingLeft: 10 },
  replyContainer: { backgroundColor: '#f7fafc', borderRadius: 8, padding: 10, marginBottom: 6 },
  replyingToContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#e2e8f0', paddingVertical: 4, paddingHorizontal: 12, borderRadius: 12, marginBottom: 8 },
  replyingToText: { color: '#4a5568', fontSize: 12 },
  commentInputContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  commentInput: { flex: 1, height: 50, backgroundColor: '#fff', borderRadius: 25, paddingHorizontal: 20, borderWidth: 1, borderColor: '#e2e8f0', marginRight: 10 },
  commentButton: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#2d3748', justifyContent: 'center', alignItems: 'center' },
  editModalContent: { backgroundColor: '#1a202c', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, borderTopWidth: 1, borderTopColor: '#4a5568'},
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#e2e8f0', textAlign: 'center', marginBottom: 24 },
  editSectionTitle: { fontSize: 16, fontWeight: '600', color: '#a0aec0', marginBottom: 12 },
  avatarSelectionContainer: { paddingHorizontal: 10, alignItems: 'center', marginBottom: 24 },
  avatarOption: { width: 70, height: 70, borderRadius: 35, marginHorizontal: 8, borderWidth: 3, borderColor: '#4a5568' },
  avatarOptionSelected: { borderColor: '#e2e8f0', transform: [{ scale: 1.1 }] },
  bioInput: { backgroundColor: '#2d3748', borderRadius: 12, padding: 16, height: 100, fontSize: 16, color: '#e2e8f0', textAlignVertical: 'top', marginBottom: 24, borderWidth: 1, borderColor: '#4a5568' },
  feedEndContainer: { height: Dimensions.get('window').height, justifyContent: 'center', alignItems: 'center' },
  feedEndText: { fontSize: 18, fontWeight: '600', color: '#718096', marginTop: 16 },
  addFriendButton: { position: 'absolute', bottom: 30, right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: '#2d3748', justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4 },
  feedbackText: { color: '#e2e8f0', textAlign: 'center', marginBottom: 15, fontSize: 14, fontStyle: 'italic' },
  requestsContainer: { marginBottom: 20 },
  chatsContainer: { marginBottom: 20 },
  noRequestsText: { color: '#a0aec0', textAlign: 'center', marginTop: 20, fontStyle: 'italic', fontSize: 16 },
  requestItem: { backgroundColor: '#2d3748', padding: 12, borderRadius: 12, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  requestName: { color: '#e2e8f0', fontSize: 16, fontWeight: '600', marginLeft: 10 },
  requestButtons: { flexDirection: 'row' },
  requestButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  acceptButton: { backgroundColor: '#38A169' },
  declineButton: { backgroundColor: '#E53E3E' },
  chatItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2d3748' },
  chatAvatar: { width: 50, height: 50, borderRadius: 25, marginRight: 12 },
  chatTextContainer: { flex: 1 },
  chatName: { color: '#e2e8f0', fontSize: 16, fontWeight: 'bold' },
  chatLastMessage: { color: '#a0aec0', fontSize: 14, marginTop: 4, fontStyle: 'italic'},
  chatScreenContainer: { flex: 1, backgroundColor: '#1a202c' },
  messageList: { flex: 1, },
  chatInputContainer: { flexDirection: 'row', alignItems: 'center', padding: 10, borderTopWidth: 1, borderTopColor: '#2d3748', backgroundColor: '#1a202c' },
  chatTextInput: { flex: 1, height: 45, backgroundColor: '#2d3748', borderRadius: 25, paddingHorizontal: 20, color: '#e2e8f0', marginRight: 10 },
  sendButton: { width: 45, height: 45, borderRadius: 25, backgroundColor: '#4a5568', justifyContent: 'center', alignItems: 'center' },
  messageBubble: { paddingVertical: 10, paddingHorizontal: 15, borderRadius: 20, marginBottom: 10, maxWidth: '80%' },
  sentBubble: { backgroundColor: '#2d3748', alignSelf: 'flex-end' },
  receivedBubble: { backgroundColor: '#4a5568', alignSelf: 'flex-start' },
  messageText: { color: '#e2e8f0', fontSize: 16 },
  // YENİ EKLENDİ: BAŞARIM MODALI STİLLERİ
  achievementsModalContent: {
    height: '75%',
    backgroundColor: '#f0f2f5',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  achievementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  achievementItemLocked: {
    backgroundColor: '#e2e8f0',
  },
  achievementIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  achievementIconContainerEarned: {
    backgroundColor: '#38A169',
  },
  achievementTextContainer: {
    flex: 1,
  },
  achievementTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a202c',
  },
  achievementTitleLocked: {
    color: '#718096',
  },
  achievementDescription: {
    fontSize: 14,
    color: '#4a5568',
    marginTop: 2,
  },
});

export default App;
