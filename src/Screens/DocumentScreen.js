import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Image, Platform, Modal, FlatList, Alert, RefreshControl, TextInput } from 'react-native'
import React, { useState, useEffect } from 'react'
import LinearGradient from 'react-native-linear-gradient'
import { verticalScale, scale, moderateScale } from '../utils/Responsive'
import { useNavigation } from '@react-navigation/native'
import Share from 'react-native-share'
import RNFS from 'react-native-fs'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function DocumentScreen({ route }) {
  const navigation = useNavigation();
  const [savedDocuments, setSavedDocuments] = useState([]);
  const [folders, setFolders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [showDocumentOptionsModal, setShowDocumentOptionsModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState(null);

  // Route'dan gelen yeni belge
  useEffect(() => {
    if (route?.params?.newDocument) {
      addNewDocument(route.params.newDocument);
    }
  }, [route?.params?.newDocument]);

  // Belgelerim'i yükle
  useEffect(() => {
    loadDocuments();
    loadFolders();
  }, []);

  // Tarihi formatlama fonksiyonu
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR') + ' ' + date.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Dosya boyutunu formatlama fonksiyonu
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  // Belgeleri yükle
  const loadDocuments = async () => {
    try {
      setIsLoading(true);

      // AsyncStorage'dan kaydedilen belgeleri yükle
      const storedDocs = await AsyncStorage.getItem('savedDocuments');
      if (storedDocs) {
        const documents = JSON.parse(storedDocs);
        // Dosyaların gerçekten var olup olmadığını kontrol et
        const validDocuments = [];
        for (const doc of documents) {
          const exists = await RNFS.exists(doc.uri.replace('file://', ''));
          if (exists) {
            validDocuments.push(doc);
          }
        }
        setSavedDocuments(validDocuments);

        // Geçersiz dosyaları temizle
        if (validDocuments.length !== documents.length) {
          await AsyncStorage.setItem('savedDocuments', JSON.stringify(validDocuments));
        }
      }
    } catch (error) {
      console.error('Belgeler yüklenirken hata:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Klasörleri yükle
  const loadFolders = async () => {
    try {
      const storedFolders = await AsyncStorage.getItem('documentFolders');
      if (storedFolders) {
        setFolders(JSON.parse(storedFolders));
      }
    } catch (error) {
      console.error('Klasörler yüklenirken hata:', error);
    }
  };

  // Yeni belge ekle
  const addNewDocument = async (newDoc) => {
    try {
      const timestamp = new Date().toISOString();
      const document = {
        id: Date.now().toString(),
        fileName: newDoc.fileName,
        fileSize: newDoc.fileSize,
        uri: newDoc.pdfUri,
        date: newDoc.date || timestamp,
        folderId: selectedFolder?.id || null,
        type: 'pdf'
      };

      const updatedDocs = [...savedDocuments, document];
      setSavedDocuments(updatedDocs);

      // AsyncStorage'a kaydet
      await AsyncStorage.setItem('savedDocuments', JSON.stringify(updatedDocs));

      Alert.alert(
        '✅ Başarılı',
        'Belge belgelerinize eklendi!',
        [{ text: 'Tamam' }]
      );
    } catch (error) {
      console.error('Belge eklenirken hata:', error);
      Alert.alert(
        '❌ Hata',
        'Belge eklenirken bir hata oluştu.',
        [{ text: 'Tamam' }]
      );
    }
  };

  // Refresh fonksiyonu
  const onRefresh = async () => {
    setRefreshing(true);
    await loadDocuments();
    await loadFolders();
    setRefreshing(false);
  };

  // Belgeyi sil
  const deleteDocument = async (docId) => {
    try {
      const updatedDocs = savedDocuments.filter(doc => doc.id !== docId);
      setSavedDocuments(updatedDocs);
      await AsyncStorage.setItem('savedDocuments', JSON.stringify(updatedDocs));

      Alert.alert(
        '✅ Başarılı',
        'Belge silindi.',
        [{ text: 'Tamam' }]
      );
    } catch (error) {
      console.error('Belge silinirken hata:', error);
    }
  };

  // Belgeyi paylaş
  const shareDocument = async (document) => {
    try {
      const shareOptions = {
        title: 'Belge Paylaş',
        url: document.uri,
        type: 'application/pdf',
        filename: document.fileName
      };

      await Share.open(shareOptions);
    } catch (error) {
      console.error('Paylaşım hatası:', error);
      if (error.message !== 'User did not share') {
        Alert.alert(
          '❌ Hata',
          'Belge paylaşılırken bir hata oluştu.',
          [{ text: 'Tamam' }]
        );
      }
    }
  };

  // Klasör oluştur
  const createFolder = async () => {
    if (!newFolderName.trim()) {
      Alert.alert('Uyarı', 'Klasör adı boş olamaz!');
      return;
    }

    try {
      const newFolder = {
        id: Date.now().toString(),
        name: newFolderName.trim(),
        createdAt: new Date().toISOString()
      };

      const updatedFolders = [...folders, newFolder];
      setFolders(updatedFolders);
      await AsyncStorage.setItem('documentFolders', JSON.stringify(updatedFolders));

      setNewFolderName('');
      setShowCreateFolderModal(false);

      Alert.alert(
        '✅ Başarılı',
        'Klasör oluşturuldu!',
        [{ text: 'Tamam' }]
      );
    } catch (error) {
      console.error('Klasör oluşturulurken hata:', error);
      Alert.alert(
        '❌ Hata',
        'Klasör oluşturulurken bir hata oluştu.',
        [{ text: 'Tamam' }]
      );
    }
  };

  // Belge seçenekleri modalını aç
  const showDocumentOptions = (document) => {
    setSelectedDocument(document);
    setShowDocumentOptionsModal(true);
  };

  // Belge öğesi render fonksiyonu
  const renderDocumentItem = ({ item }) => (
    <TouchableOpacity
      style={styles.documentItem}
      onPress={() => showDocumentOptions(item)}
    >
      <View style={styles.documentIcon}>
        <Image
          source={require('../Assets/document.png')}
          style={styles.iconImage}
        />
      </View>
      <View style={styles.documentInfo}>
        <Text style={styles.documentName} numberOfLines={2}>
          {item.fileName}
        </Text>
        <Text style={styles.documentSize}>
          {formatFileSize(item.fileSize)}
        </Text>
        <Text style={styles.documentDate}>
          {formatDate(item.date)}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.moreButton}
        onPress={() => showDocumentOptions(item)}
      >
        <Text style={styles.moreText}>⋮</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  // Klasör öğesi render fonksiyonu
  const renderFolderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.folderItem}
      onPress={() => setSelectedFolder(item)}
    >
      <View style={styles.folderIcon}>
        <Image
          source={require('../Assets/folder.png')}
          style={styles.iconImage}
        />
      </View>
      <View style={styles.folderInfo}>
        <Text style={styles.folderName}>
          {item.name}
        </Text>
        <Text style={styles.folderDate}>
          {formatDate(item.createdAt)}
        </Text>
      </View>
      {selectedFolder?.id === item.id && (
        <View style={styles.selectedIndicator}>
          <Text style={styles.selectedText}>✓</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  // Filtrelenmiş belgeler (seçili klasöre göre)
  const filteredDocuments = selectedFolder
    ? savedDocuments.filter(doc => doc.folderId === selectedFolder.id)
    : savedDocuments.filter(doc => !doc.folderId);

  return (
    <LinearGradient
      colors={['#1b46b5ff', '#711EA2', '#1149D3']}
      locations={[0, 0.6, 1]}
      start={{ x: 0, y: 0.3 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Image source={require('../Assets/back.png')} style={styles.backIcon} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Belgelerim</Text>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowCreateFolderModal(true)}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ffffff"
            colors={['#ffffff']}
          />
        }
      >
        {/* Klasörler Bölümü */}
        {folders.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Klasörler</Text>
            <FlatList
              data={folders}
              renderItem={renderFolderItem}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.folderList}
            />
          </View>
        )}

        {/* Belgeler Bölümü */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {selectedFolder ? `${selectedFolder.name} - Belgeler` : 'Tüm Belgeler'} ({filteredDocuments.length})
            </Text>
            {selectedFolder && (
              <TouchableOpacity
                style={styles.clearFilterButton}
                onPress={() => setSelectedFolder(null)}
              >
                <Text style={styles.clearFilterText}>Tümünü Göster</Text>
              </TouchableOpacity>
            )}
          </View>

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Yükleniyor...</Text>
            </View>
          ) : filteredDocuments.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Image
                source={require('../Assets/document.png')}
                style={styles.emptyIcon}
              />
              <Text style={styles.emptyText}>
                {selectedFolder ? 'Bu klasörde henüz belge yok' : 'Henüz belge yok'}
              </Text>
              <Text style={styles.emptySubtext}>
                Belge Tarama sayfasından belge ekleyebilirsiniz
              </Text>
              <TouchableOpacity
                style={styles.scanButton}
                onPress={() => navigation.navigate('ScanScreen')}
              >
                <Text style={styles.scanButtonText}>Belge Tara</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={filteredDocuments}
              renderItem={renderDocumentItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.documentsList}
            />
          )}
        </View>
      </ScrollView>

      {/* Klasör Oluştur Modalı */}
      <Modal
        visible={showCreateFolderModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreateFolderModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.createFolderModal}>
            <Text style={styles.modalTitle}>Yeni Klasör</Text>

            <TextInput
              style={styles.folderNameInput}
              placeholder="Klasör adı girin..."
              placeholderTextColor="#999"
              value={newFolderName}
              onChangeText={setNewFolderName}
              autoFocus
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => {
                  setShowCreateFolderModal(false);
                  setNewFolderName('');
                }}
              >
                <Text style={styles.modalCancelText}>İptal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalCreateButton}
                onPress={createFolder}
              >
                <Text style={styles.modalCreateText}>Oluştur</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Belge Seçenekleri Modalı */}
      <Modal
        visible={showDocumentOptionsModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowDocumentOptionsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.documentOptionsModal}>
            <Text style={styles.modalTitle}>
              {selectedDocument?.fileName}
            </Text>

            <View style={styles.documentOptionsActions}>
              <TouchableOpacity
                style={styles.optionButton}
                onPress={() => {
                  setShowDocumentOptionsModal(false);
                  shareDocument(selectedDocument);
                }}
              >
                <Image
                  source={require('../Assets/share.png')}
                  style={styles.optionIcon}
                />
                <Text style={styles.optionText}>Paylaş</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.optionButton, styles.deleteOption]}
                onPress={() => {
                  setShowDocumentOptionsModal(false);
                  Alert.alert(
                    '🗑️ Belgeyi Sil',
                    'Bu belgeyi silmek istediğinizden emin misiniz?',
                    [
                      { text: 'İptal', style: 'cancel' },
                      {
                        text: 'Sil',
                        style: 'destructive',
                        onPress: () => deleteDocument(selectedDocument.id)
                      }
                    ]
                  );
                }}
              >
                <Image
                  source={require('../Assets/delete.png')}
                  style={[styles.optionIcon, { tintColor: '#dc3545' }]}
                />
                <Text style={[styles.optionText, { color: '#dc3545' }]}>Sil</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowDocumentOptionsModal(false)}
            >
              <Text style={styles.modalCloseText}>Kapat</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(20),
    paddingTop: Platform.OS === 'ios' ? verticalScale(60) : verticalScale(40),
    paddingBottom: verticalScale(20),
  },
  backButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: scale(40),
    height: scale(40),
    borderRadius: moderateScale(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    width: scale(20),
    height: scale(20),
    tintColor: '#ffffff',
  },
  headerTitle: {
    fontSize: moderateScale(24),
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: scale(40),
    height: scale(40),
    borderRadius: moderateScale(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: moderateScale(24),
    color: '#ffffff',
    fontWeight: '300',
  },
  content: {
    flex: 1,
    paddingHorizontal: scale(20),
  },
  section: {
    marginBottom: verticalScale(30),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(15),
  },
  sectionTitle: {
    fontSize: moderateScale(18),
    fontWeight: '700',
    color: '#ffffff',
  },
  clearFilterButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: scale(12),
    paddingVertical: verticalScale(6),
    borderRadius: moderateScale(8),
  },
  clearFilterText: {
    fontSize: moderateScale(12),
    color: '#ffffff',
    fontWeight: '600',
  },
  folderList: {
    paddingVertical: verticalScale(10),
  },
  folderItem: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: moderateScale(12),
    padding: scale(15),
    marginRight: scale(15),
    minWidth: scale(120),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  folderIcon: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: moderateScale(10),
    padding: scale(8),
    marginBottom: verticalScale(8),
  },
  iconImage: {
    width: scale(24),
    height: scale(24),
    tintColor: '#ffffff',
  },
  folderInfo: {
    alignItems: 'center',
  },
  folderName: {
    fontSize: moderateScale(14),
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: verticalScale(4),
  },
  folderDate: {
    fontSize: moderateScale(10),
    color: '#ffffff',
    opacity: 0.7,
  },
  selectedIndicator: {
    position: 'absolute',
    top: scale(5),
    right: scale(5),
    backgroundColor: '#28a745',
    borderRadius: moderateScale(10),
    width: scale(20),
    height: scale(20),
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedText: {
    fontSize: moderateScale(12),
    color: '#ffffff',
    fontWeight: 'bold',
  },
  documentsList: {
    paddingBottom: verticalScale(20),
  },
  documentItem: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: moderateScale(12),
    padding: scale(15),
    marginBottom: verticalScale(12),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  documentIcon: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: moderateScale(10),
    padding: scale(8),
    marginRight: scale(15),
  },
  documentInfo: {
    flex: 1,
  },
  documentName: {
    fontSize: moderateScale(16),
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: verticalScale(4),
  },
  documentSize: {
    fontSize: moderateScale(12),
    color: '#ffffff',
    opacity: 0.7,
    marginBottom: verticalScale(2),
  },
  documentDate: {
    fontSize: moderateScale(12),
    color: '#ffffff',
    opacity: 0.6,
  },
  moreButton: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: moderateScale(8),
    padding: scale(8),
  },
  moreText: {
    fontSize: moderateScale(16),
    color: '#ffffff',
    fontWeight: 'bold',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: verticalScale(40),
  },
  loadingText: {
    fontSize: moderateScale(16),
    color: '#ffffff',
    opacity: 0.7,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: verticalScale(40),
  },
  emptyIcon: {
    width: scale(60),
    height: scale(60),
    tintColor: '#ffffff',
    opacity: 0.3,
    marginBottom: verticalScale(20),
  },
  emptyText: {
    fontSize: moderateScale(16),
    color: '#ffffff',
    opacity: 0.7,
    marginBottom: verticalScale(8),
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: moderateScale(14),
    color: '#ffffff',
    opacity: 0.5,
    textAlign: 'center',
    marginBottom: verticalScale(20),
  },
  scanButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(20),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  scanButtonText: {
    fontSize: moderateScale(14),
    color: '#ffffff',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  createFolderModal: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(20),
    padding: scale(20),
    width: '85%',
  },
  modalTitle: {
    fontSize: moderateScale(18),
    fontWeight: '700',
    color: '#333',
    marginBottom: verticalScale(20),
    textAlign: 'center',
  },
  folderNameInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: moderateScale(12),
    padding: scale(15),
    fontSize: moderateScale(16),
    color: '#333',
    marginBottom: verticalScale(20),
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalCancelButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(20),
    flex: 0.45,
  },
  modalCancelText: {
    fontSize: moderateScale(16),
    color: '#666',
    fontWeight: '600',
    textAlign: 'center',
  },
  modalCreateButton: {
    backgroundColor: '#1149D3',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(20),
    flex: 0.45,
  },
  modalCreateText: {
    fontSize: moderateScale(16),
    color: '#ffffff',
    fontWeight: '600',
    textAlign: 'center',
  },
  documentOptionsModal: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(20),
    padding: scale(20),
    width: '85%',
  },
  documentOptionsActions: {
    marginVertical: verticalScale(20),
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: moderateScale(12),
    padding: scale(15),
    marginBottom: verticalScale(12),
  },
  deleteOption: {
    backgroundColor: '#fff5f5',
  },
  optionIcon: {
    width: scale(20),
    height: scale(20),
    tintColor: '#1149D3',
    marginRight: scale(12),
  },
  optionText: {
    fontSize: moderateScale(16),
    color: '#333',
    fontWeight: '600',
  },
  modalCloseButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(20),
    alignSelf: 'center',
  },
  modalCloseText: {
    fontSize: moderateScale(16),
    color: '#666',
    fontWeight: '600',
  },
});
