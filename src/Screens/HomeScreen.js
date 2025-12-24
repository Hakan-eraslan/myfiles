import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ScrollView,
  Dimensions,
  Modal,
  Platform,
  RefreshControl,
} from 'react-native';
import RNFS from 'react-native-fs';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
// import DocumentScanner from 'react-native-document-scanner-plugin';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import { useNavigation } from '@react-navigation/native';
// import RNHTMLtoPDF from 'react-native-html-to-pdf';
// import Pdf from 'react-native-pdf';

const { width, height } = Dimensions.get('window');

// Scaling functions for responsive design
const scale = (size) => (width / 320) * size;
const verticalScale = (size) => (height / 568) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;

const HomeScreen = () => {
  const navigation = useNavigation();

  const [selectedImage, setSelectedImage] = useState(null);
  const [savedImages, setSavedImages] = useState([]);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showFileOptionsModal, setShowFileOptionsModal] = useState(false);
  const [showImagePreviewModal, setShowImagePreviewModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showScannedModal, setShowScannedModal] = useState(false);
  const [showWebFileSelector, setShowWebFileSelector] = useState(false);
  const [currentPreviewImage, setCurrentPreviewImage] = useState(null);
  const [isDocumentLoading, setIsDocumentLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [scannedDocs, setScannedDocs] = useState([]);
  const [webViewUrl, setWebViewUrl] = useState('');
  const [availableFiles, setAvailableFiles] = useState([]);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [currentPdfPath, setCurrentPdfPath] = useState(null);
  const [isCreatingPdf, setIsCreatingPdf] = useState(false);

  // İşlem adımları
  const operationSteps = [
    {
      id: 'select',
      title: 'Görüntü Seç',
      subtitle: 'Galeri, kamera veya tarayıcı ile',
      icon: '📷',
      step: 1
    },
    {
      id: 'preview',
      title: 'Önizleme',
      subtitle: 'Seçilen görüntüyü kontrol edin',
      icon: '👁️',
      step: 2
    },
    {
      id: 'save',
      title: 'Kaydet',
      subtitle: 'Görüntüyü cihaza kaydedin',
      icon: '💾',
      step: 3
    }
  ];

  // Kaydedilen görüntüleri yükle
  const loadSavedImages = async () => {
    try {
      setIsDocumentLoading(true);
      const existingImages = await AsyncStorage.getItem('savedImages');
      if (existingImages) {
        const images = JSON.parse(existingImages);
        // Dosyaların gerçekten var olup olmadığını kontrol et
        const validImages = [];
        for (const image of images) {
          const exists = await RNFS.exists(image.uri);
          if (exists) {
            validImages.push(image);
          }
        }
        setSavedImages(validImages);

        // Geçersiz dosyaları AsyncStorage'dan temizle
        if (validImages.length !== images.length) {
          await AsyncStorage.setItem('savedImages', JSON.stringify(validImages));
        }
      }
      setIsDocumentLoading(false);
    } catch (error) {
      console.error('Görüntüler yüklenirken hata:', error);
      setIsDocumentLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadSavedImages();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSavedImages();
    setRefreshing(false);
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR') + ' ' + date.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 KB';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const formatFileType = (fileType, fileName) => {
    if (fileType && fileType.includes('image')) {
      return 'Görüntü Dosyası';
    } else if (fileType && fileType.includes('pdf')) {
      return 'PDF Dosyası';
    } else if (fileType && (fileType.includes('document') || fileType.includes('doc'))) {
      return 'Döküman';
    } else if (fileType && fileType.includes('text')) {
      return 'Metin Dosyası';
    } else {
      // Dosya uzantısından tahmin et
      const extension = fileName?.split('.').pop()?.toLowerCase();
      switch (extension) {
        case 'jpg':
        case 'jpeg':
        case 'png':
        case 'gif':
        case 'bmp':
          return 'Görüntü Dosyası';
        case 'pdf':
          return 'PDF Dosyası';
        case 'doc':
        case 'docx':
          return 'Word Dökümanı';
        case 'txt':
          return 'Metin Dosyası';
        case 'mp4':
        case 'avi':
        case 'mov':
          return 'Video Dosyası';
        case 'mp3':
        case 'wav':
          return 'Ses Dosyası';
        default:
          return 'Dosya';
      }
    }
  };

  const getFileIcon = (fileType, fileName) => {
    if (fileType && fileType.includes('image')) {
      return null; // Gerçek görüntüyü göster
    } else if (fileType && fileType.includes('pdf')) {
      return '📄';
    } else if (fileType && (fileType.includes('document') || fileType.includes('doc'))) {
      return '📝';
    } else if (fileType && fileType.includes('text')) {
      return '📋';
    } else {
      const extension = fileName?.split('.').pop()?.toLowerCase();
      switch (extension) {
        case 'jpg':
        case 'jpeg':
        case 'png':
        case 'gif':
        case 'bmp':
          return null; // Gerçek görüntüyü göster
        case 'pdf':
          return '📄';
        case 'doc':
        case 'docx':
          return '📝';
        case 'txt':
          return '📋';
        case 'mp4':
        case 'avi':
        case 'mov':
          return '🎬';
        case 'mp3':
        case 'wav':
          return '🎵';
        default:
          return '📁';
      }
    }
  };

  const isImageFile = (fileType, fileName) => {
    if (fileType && fileType.includes('image')) {
      return true;
    }
    const extension = fileName?.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'bmp'].includes(extension);
  };

  const selectImage = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
    };

    launchImageLibrary(options, async (response) => {
      if (response.didCancel || response.errorMessage) {
        return;
      }

      if (response.assets && response.assets[0]) {
        const imageUri = response.assets[0].uri;
        // Direkt olarak kaydet
        await saveImageFromUri(imageUri, 'Galeri Görüntüsü');
      }
    });
  };

  const takePhoto = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 1,
    };

    launchCamera(options, async (response) => {
      if (response.didCancel || response.errorMessage) {
        return;
      }

      if (response.assets && response.assets[0]) {
        const imageUri = response.assets[0].uri;
        // Direkt olarak kaydet
        await saveImageFromUri(imageUri, 'Kamera Görüntüsü');
      }
    });
  };

  const scanDocument = async () => {
    Alert.alert('Bilgi', 'Belge tarama özelliği geçici olarak devre dışı');
    return;

    // try {
    //   const result = await DocumentScanner.scanDocument();
    //   let newImage = null;

    //   if (result && result.scannedImages) {
    //     if (Array.isArray(result.scannedImages)) {
    //       newImage = result.scannedImages[0]; // İlk taranmış görüntüyü al
    //     } else if (typeof result.scannedImages === 'string') {
    //       newImage = result.scannedImages;
    //     }
    //   }

    //   if (newImage) {
    //     // Direkt olarak kaydet
    //     await saveImageFromUri(newImage, 'Taranmış Belge');
    //   }
    // } catch (e) {
    //   console.log('Belge tarama iptal edildi:', e);
    // }
  };

  // Yeni fonksiyon: URI'den görüntü kaydetme
  const saveImageFromUri = async (imageUri, displayName) => {
    try {
      setIsDocumentLoading(true);

      // Benzersiz dosya adı oluştur
      const timestamp = Date.now();
      const fileName = `image_${timestamp}.jpg`;
      const documentsPath = RNFS.DocumentDirectoryPath;
      const filePath = `${documentsPath}/${fileName}`;

      // Görüntüyü kopyala
      await RNFS.copyFile(imageUri, filePath);

      // Dosya boyutunu al
      const fileStats = await RNFS.stat(filePath);

      // AsyncStorage'a kaydet
      const savedImage = {
        id: timestamp.toString(),
        uri: filePath,
        name: fileName,
        savedAt: new Date().toISOString(),
        fileSize: fileStats.size,
        fileType: 'image/jpeg',
        displayName: `${displayName} - ${new Date().toLocaleDateString('tr-TR')}`
      };

      // Mevcut kayıtlı görüntüleri al
      const existingImages = await AsyncStorage.getItem('savedImages');
      const images = existingImages ? JSON.parse(existingImages) : [];

      // Yeni görüntüyü ekle
      images.push(savedImage);

      // Güncellenmiş listeyi kaydet
      await AsyncStorage.setItem('savedImages', JSON.stringify(images));

      Alert.alert('Başarılı', 'Görüntü başarıyla kaydedildi!');
      setIsDocumentLoading(false);

      // Listeyi yenile
      loadSavedImages();
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      Alert.alert('Hata', 'Görüntü kaydedilemedi');
      setIsDocumentLoading(false);
    }
  };

  const selectSavedImage = (savedFile) => {
    if (isImageFile(savedFile.fileType, savedFile.originalName || savedFile.name)) {
      // Görüntü dosyası ise önizleme adımına geç
      setSelectedImage(savedFile.uri);
      setCurrentStep(1);
    } else if (savedFile.fileType === 'application/pdf') {
      // PDF dosyası ise PDF görüntüleyiciyi aç
      viewPdf(savedFile.uri);
    } else {
      // Diğer dosyalar için bilgi göster
      Alert.alert(
        'Dosya Bilgisi',
        `Dosya: ${savedFile.originalName || savedFile.name}\nTür: ${formatFileType(savedFile.fileType, savedFile.originalName || savedFile.name)}\nBoyut: ${formatFileSize(savedFile.fileSize || 0)}\nKayıt Tarihi: ${formatDate(savedFile.savedAt)}`,
        [
          { text: 'Tamam', style: 'default' }
        ]
      );
    }
    setShowImageModal(false);
  };

  const previewImage = () => {
    if (selectedImage) {
      setCurrentPreviewImage(selectedImage);
      setShowImagePreviewModal(true);
    }
  };

  const removeSelectedImage = () => {
    Alert.alert(
      'Görüntüyü Kaldır',
      'Seçilen görüntüyü kaldırmak istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Kaldır',
          style: 'destructive',
          onPress: () => {
            setSelectedImage(null);
            setCurrentStep(0);
          }
        }
      ]
    );
  };

  const saveImage = async () => {
    if (!selectedImage) {
      Alert.alert('Hata', 'Lütfen önce bir görüntü seçin');
      return;
    }

    try {
      setIsDocumentLoading(true);

      // Benzersiz dosya adı oluştur
      const timestamp = Date.now();
      const fileName = `image_${timestamp}.jpg`;
      const documentsPath = RNFS.DocumentDirectoryPath;
      const filePath = `${documentsPath}/${fileName}`;

      // Görüntüyü kopyala
      await RNFS.copyFile(selectedImage, filePath);

      // Dosya boyutunu al
      const fileStats = await RNFS.stat(filePath);

      // AsyncStorage'a kaydet
      const savedImage = {
        id: timestamp.toString(),
        uri: filePath,
        name: fileName,
        savedAt: new Date().toISOString(),
        fileSize: fileStats.size,
        displayName: `Görüntü ${new Date().toLocaleDateString('tr-TR')}`
      };

      // Mevcut kayıtlı görüntüleri al
      const existingImages = await AsyncStorage.getItem('savedImages');
      const images = existingImages ? JSON.parse(existingImages) : [];

      // Yeni görüntüyü ekle
      images.push(savedImage);

      // Güncellenmiş listeyi kaydet
      await AsyncStorage.setItem('savedImages', JSON.stringify(images));

      Alert.alert('Başarılı', 'Görüntü başarıyla kaydedildi!');
      setSelectedImage(null);
      setCurrentStep(0);
      setIsDocumentLoading(false);

      // Listeyi yenile
      loadSavedImages();
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      Alert.alert('Hata', 'Görüntü kaydedilemedi');
      setIsDocumentLoading(false);
    }
  };

  // PDF oluşturma fonksiyonu
  const createPdfFromImages = async () => {
    Alert.alert('Bilgi', 'PDF oluşturma özelliği geçici olarak devre dışı');
    return;

    // if (savedImages.length === 0) {
    //   Alert.alert('Uyarı', 'PDF oluşturmak için en az bir görüntü gerekli');
    //   return;
    // }

    // try {
    //   setIsCreatingPdf(true);
    //   // PDF creation code is temporarily disabled
    // } catch (error) {
    //   console.error('PDF oluşturma hatası:', error);
    //   setIsCreatingPdf(false);
    //   Alert.alert('Hata', 'PDF oluşturulamadı');
    // }
  };

  // PDF görüntüleme fonksiyonu
  const viewPdf = (pdfPath) => {
    Alert.alert('Bilgi', 'PDF görüntüleme özelliği geçici olarak devre dışı');
    // setCurrentPdfPath(pdfPath);
    // setShowPdfModal(true);
  };

  // WebView tabanlı dosya seçici (FirmaCom'dan uyarlandı)
  const openWebFileSelector = () => {
    console.log('WebView dosya seçici açılıyor...');
    setWebViewUrl('file://');
    setShowWebFileSelector(true);
    loadAvailableFiles();
  };

  // Mevcut dosyaları yükle
  const loadAvailableFiles = async () => {
    try {
      console.log('Dosyalar yükleniyor...');
      const documentsPath = RNFS.DocumentDirectoryPath;
      const downloadPath = RNFS.DownloadDirectoryPath || documentsPath;

      console.log('Documents Path:', documentsPath);
      console.log('Download Path:', downloadPath);

      // Belgelerim klasörü
      const documentsFiles = await RNFS.readDir(documentsPath);
      console.log('Documents Files:', documentsFiles.length);

      // İndirilenler klasörü (Android)
      let downloadFiles = [];
      if (Platform.OS === 'android') {
        try {
          downloadFiles = await RNFS.readDir(downloadPath);
          console.log('Download Files:', downloadFiles.length);
        } catch (e) {
          console.log('İndirilenler klasörü okunamadı:', e);
        }
      }

      // DCIM/Camera klasörü (Resimler)
      let cameraFiles = [];
      if (Platform.OS === 'android') {
        try {
          const dcimPath = '/storage/emulated/0/DCIM/Camera';
          const exists = await RNFS.exists(dcimPath);
          console.log('DCIM Camera exists:', exists);
          if (exists) {
            cameraFiles = await RNFS.readDir(dcimPath);
            console.log('Camera Files:', cameraFiles.length);
          }
        } catch (e) {
          console.log('Kamera klasörü okunamadı:', e);
        }
      }

      // Test dosyası oluştur
      try {
        const testFilePath = documentsPath + '/test_document.txt';
        const testFileExists = await RNFS.exists(testFilePath);
        if (!testFileExists) {
          await RNFS.writeFile(testFilePath, 'Bu bir test dosyasıdır.', 'utf8');
          console.log('Test dosyası oluşturuldu:', testFilePath);
        }
      } catch (e) {
        console.log('Test dosyası oluşturulamadı:', e);
      }

      // Dosyaları birleştir ve filtrele
      const allFiles = [...documentsFiles, ...downloadFiles, ...cameraFiles]
        .filter(file => !file.isDirectory())
        .filter(file => {
          const ext = file.name.toLowerCase().split('.').pop();
          return ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx', 'txt'].includes(ext);
        })
        .map(file => ({
          ...file,
          displayName: file.name,
          fileType: getFileTypeFromExtension(file.name),
          icon: getFileIconFromExtension(file.name)
        }));

      console.log('Filtrelenmiş dosyalar:', allFiles.length);
      console.log('Dosya listesi:', allFiles.map(f => f.name));
      setAvailableFiles(allFiles);
    } catch (error) {
      console.error('Dosyalar yüklenirken hata:', error);
    }
  };

  // Dosya türünü uzantıdan belirle
  const getFileTypeFromExtension = (fileName) => {
    const ext = fileName.toLowerCase().split('.').pop();
    switch (ext) {
      case 'pdf': return 'application/pdf';
      case 'jpg':
      case 'jpeg':
      case 'png': return 'image/' + ext;
      case 'doc':
      case 'docx': return 'application/msword';
      case 'txt': return 'text/plain';
      default: return 'application/octet-stream';
    }
  };

  // Dosya ikonunu uzantıdan belirle
  const getFileIconFromExtension = (fileName) => {
    const ext = fileName.toLowerCase().split('.').pop();
    switch (ext) {
      case 'pdf': return '📄';
      case 'jpg':
      case 'jpeg':
      case 'png': return '🖼️';
      case 'doc':
      case 'docx': return '📝';
      case 'txt': return '📋';
      default: return '📁';
    }
  };

  // Dosya seçimi (WebView olmadan)
  const selectFileFromList = async (file) => {
    console.log('Dosya seçildi:', file);

    try {
      setIsDocumentLoading(true);

      // Benzersiz dosya adı oluştur
      const timestamp = Date.now();
      const fileName = `file_${timestamp}_${file.name}`;
      const documentsPath = RNFS.DocumentDirectoryPath;
      const destinationPath = `${documentsPath}/${fileName}`;

      // Dosyayı kopyala
      await RNFS.copyFile(file.path, destinationPath);

      // Dosya bilgilerini al
      const fileStats = await RNFS.stat(destinationPath);

      // AsyncStorage'a kaydet
      const savedFile = {
        id: timestamp.toString(),
        uri: destinationPath,
        name: fileName,
        originalName: file.name,
        fileType: file.fileType,
        savedAt: new Date().toISOString(),
        fileSize: fileStats.size,
        displayName: file.name
      };

      // Mevcut kayıtlı dosyaları al
      const existingImages = await AsyncStorage.getItem('savedImages');
      const images = existingImages ? JSON.parse(existingImages) : [];

      // Yeni dosyayı ekle
      images.push(savedFile);

      // Güncellenmiş listeyi kaydet
      await AsyncStorage.setItem('savedImages', JSON.stringify(images));

      Alert.alert('Başarılı', 'Dosya başarıyla kaydedildi!');
      setIsDocumentLoading(false);
      setShowWebFileSelector(false);

      // Listeyi yenile
      loadSavedImages();
    } catch (error) {
      console.error('Dosya kaydetme hatası:', error);
      Alert.alert('Hata', 'Dosya kaydedilemedi');
      setIsDocumentLoading(false);
    }
  };

  // Modern dosya seçme fonksiyonu (WebView tabanlı)
  const selectPDF = async () => {
    console.log('PDF seçici açılıyor...');
    // WebView yerine doğrudan dosya listesini göster
    setShowWebFileSelector(true);
    loadAvailableFiles();
  };

  // Taranmış belgeleri yükle
  const loadScannedDocuments = async () => {
    try {
      let scanPath;
      if (Platform.OS === 'ios') {
        scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
      } else {
        scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
      }

      const exists = await RNFS.exists(scanPath);
      if (exists) {
        const files = await RNFS.readDir(scanPath);
        const pdfFiles = files.filter(file => file.name.toLowerCase().endsWith('.pdf'));
        setScannedDocs(pdfFiles);
      }
    } catch (error) {
      console.error('Taranmış belgeler yüklenirken hata:', error);
    }
  };

  // Dosya seçme modalını aç (WebView tabanlı)
  const openFileSelector = () => {
    console.log('Dosya seçici modal açılıyor...');
    setShowUploadModal(true);
    loadScannedDocuments();
    loadAvailableFiles();
  };

  // Dosyayı kaydet
  const confirmFileSelection = async () => {
    if (!selectedFile) {
      Alert.alert('Hata', 'Lütfen önce bir dosya seçin');
      return;
    }

    try {
      setIsDocumentLoading(true);

      // Benzersiz dosya adı oluştur
      const timestamp = Date.now();
      const fileName = `file_${timestamp}_${selectedFile.name}`;
      const documentsPath = RNFS.DocumentDirectoryPath;
      const destinationPath = `${documentsPath}/${fileName}`;

      // Dosyayı kopyala
      await RNFS.copyFile(selectedFile.uri, destinationPath);

      // Dosya bilgilerini al
      const fileStats = await RNFS.stat(destinationPath);

      // AsyncStorage'a kaydet
      const savedFile = {
        id: timestamp.toString(),
        uri: destinationPath,
        name: fileName,
        originalName: selectedFile.name,
        fileType: selectedFile.type,
        savedAt: new Date().toISOString(),
        fileSize: fileStats.size,
        displayName: selectedFile.name
      };

      // Mevcut kayıtlı dosyaları al
      const existingImages = await AsyncStorage.getItem('savedImages');
      const images = existingImages ? JSON.parse(existingImages) : [];

      // Yeni dosyayı ekle
      images.push(savedFile);

      // Güncellenmiş listeyi kaydet
      await AsyncStorage.setItem('savedImages', JSON.stringify(images));

      Alert.alert('Başarılı', 'Dosya başarıyla kaydedildi!');
      setSelectedFile(null);
      setIsDocumentLoading(false);

      // Listeyi yenile
      loadSavedImages();
    } catch (error) {
      console.error('Kaydetme hatası:', error);
      Alert.alert('Hata', 'Dosya kaydedilemedi');
      setIsDocumentLoading(false);
    }
  };

  // Dosya seçimini iptal et
  const cancelFileSelection = () => {
    setSelectedFile(null);
  };

  // Dosya sisteminden dosya seçme fonksiyonu (WebView alternatifi)
  const pickFileFromSystem = async () => {
    // WebView tabanlı seçici kullan
    openWebFileSelector();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.smartHeader}>
        <View style={styles.headerLeft}>
          <View style={styles.appIcon}>
            <Text style={styles.appIconText}>📁</Text>
          </View>
          <Text style={styles.appTitle}>SmartFiler</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#4A90E2']}
            tintColor="#4A90E2"
          />
        }
      >
        {/* Belge Ekle Ana Card */}
        <View style={styles.addDocumentCard}>
          <View style={styles.addDocumentIcon}>
            <Text style={styles.addDocumentIconText}>📄</Text>
          </View>
          <Text style={styles.addDocumentTitle}>Belge Tarama</Text>
          <Text style={styles.addDocumentSubtitle}>
            Belge tara, yükle,{'\n'}kaydet ve düzenle
          </Text>
          <TouchableOpacity
            style={styles.addDocumentButton}
            onPress={() => navigation.navigate('ScanScreen')}
          >
            <Text style={styles.addDocumentButtonText}>Belge Tara</Text>
          </TouchableOpacity>
        </View>

        {/* Son İşlemler Bölümü */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Son İşlemler</Text>
            <TouchableOpacity onPress={() => setShowImageModal(true)}>
              <Text style={styles.sectionViewAll}>Tümünü Gör</Text>
            </TouchableOpacity>
          </View>

          {/* Son İşlemler Listesi */}
          {savedImages.length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <Text style={styles.emptyStateIcon}>�</Text>
              <Text style={styles.emptyStateText}>Henüz belge bulunmuyor</Text>
              <Text style={styles.emptyStateSubtext}>
                İlk belgenizi eklemek için yukarıdaki butonu kullanın
              </Text>
            </View>
          ) : (
            <View style={styles.recentDocuments}>
              {savedImages.slice(0, 3).map((item, index) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.documentItem}
                  onPress={() => selectSavedImage(item)}
                >
                  <View style={styles.documentItemIcon}>
                    <Text style={styles.documentItemEmoji}>
                      {item.fileType === 'application/pdf' ? '📄' :
                        isImageFile(item.fileType, item.originalName || item.name) ? '🖼️' : '📁'}
                    </Text>
                  </View>
                  <View style={styles.documentItemInfo}>
                    <Text style={styles.documentItemName} numberOfLines={1}>
                      {item.displayName || item.originalName || item.name}
                    </Text>
                    <Text style={styles.documentItemMeta}>
                      Etiket: {formatFileType(item.fileType, item.originalName || item.name)} •
                      Klasör: {item.fileType === 'application/pdf' ? 'PDF' : 'Belgeler'}
                    </Text>
                    <Text style={styles.documentItemDate}>
                      {formatDate(item.savedAt)}
                    </Text>
                  </View>
                  <View style={styles.documentItemStatus}>
                    <Text style={styles.documentItemStatusText}>✓</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* PDF Oluşturma Kartı */}
        {savedImages.filter(item => isImageFile(item.fileType, item.originalName || item.name)).length > 0 && (
          <View style={styles.pdfCreationCard}>
            <View style={styles.pdfCreationContent}>
              <Text style={styles.pdfCreationTitle}>PDF Oluştur</Text>
              <Text style={styles.pdfCreationSubtitle}>
                {savedImages.filter(item => isImageFile(item.fileType, item.originalName || item.name)).length} görüntüden PDF oluşturun
              </Text>
              <TouchableOpacity
                style={styles.pdfCreationButton}
                onPress={createPdfFromImages}
                disabled={isCreatingPdf}
              >
                <Text style={styles.pdfCreationButtonText}>
                  {isCreatingPdf ? 'Oluşturuluyor...' : 'PDF Oluştur'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Dosya Seçenekleri Modal */}
      <Modal
        visible={showFileOptionsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFileOptionsModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.fileOptionsModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Dosya Seçenekleri</Text>
              <TouchableOpacity
                onPress={() => setShowFileOptionsModal(false)}
                style={styles.modalCloseButton}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.fileOptionsContainer}>
              <TouchableOpacity
                style={styles.fileOptionButton}
                onPress={() => {
                  setShowFileOptionsModal(false);
                  openFileSelector();
                }}
              >
                <View style={styles.fileOptionIcon}>
                  <Text style={styles.fileOptionIconText}>📱</Text>
                </View>
                <View style={styles.fileOptionInfo}>
                  <Text style={styles.fileOptionTitle}>Dosya Sistemi</Text>
                  <Text style={styles.fileOptionSubtitle}>Modern dosya seçici ile</Text>
                </View>
                <Text style={styles.fileOptionArrow}>›</Text>
              </TouchableOpacity>

              <View style={styles.fileOptionSeparator} />

              <TouchableOpacity
                style={styles.fileOptionButton}
                onPress={() => {
                  setShowFileOptionsModal(false);
                  setShowImageModal(true);
                }}
              >
                <View style={styles.fileOptionIcon}>
                  <Text style={styles.fileOptionIconText}>💾</Text>
                </View>
                <View style={styles.fileOptionInfo}>
                  <Text style={styles.fileOptionTitle}>Kayıtlı Dosyalar</Text>
                  <Text style={styles.fileOptionSubtitle}>Cihazınızda kayıtlı tüm dosyalar</Text>
                </View>
                <Text style={styles.fileOptionArrow}>›</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Kayıtlı Dosyalar Modal */}
      <Modal
        visible={showImageModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowImageModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Kayıtlı Dosyalar</Text>
              <TouchableOpacity
                onPress={() => setShowImageModal(false)}
                style={styles.modalCloseButton}
              >
                <Text style={styles.modalCloseText}>×</Text>
              </TouchableOpacity>
            </View>

            {isDocumentLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Yükleniyor...</Text>
              </View>
            ) : savedImages.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>📁</Text>
                <Text style={styles.emptyText}>Henüz kaydedilmiş görüntü bulunmuyor</Text>
                <Text style={styles.emptySubText}>Ana sayfadan görüntü seçip kaydedin</Text>
              </View>
            ) : (
              <ScrollView
                style={styles.imageScrollContainer}
                showsVerticalScrollIndicator={true}
                contentContainerStyle={styles.imageScrollContent}
              >
                {savedImages.map((item, index) => (
                  <View key={item.id}>
                    <TouchableOpacity
                      style={styles.imageItem}
                      onPress={() => selectSavedImage(item)}
                    >
                      {isImageFile(item.fileType, item.originalName || item.name) ? (
                        <Image source={{ uri: item.uri }} style={styles.thumbnailImage} />
                      ) : (
                        <View style={styles.fileIconContainer}>
                          <Text style={styles.fileIconText}>
                            {getFileIcon(item.fileType, item.originalName || item.name)}
                          </Text>
                        </View>
                      )}
                      <View style={styles.imageInfo}>
                        <View style={styles.imageHeader}>
                          <View style={styles.imageDetails}>
                            <Text style={styles.imageName} numberOfLines={1}>
                              {item.displayName || item.name}
                            </Text>
                            <Text style={styles.imageType}>
                              {formatFileType(item.fileType, item.originalName || item.name)}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.imageMeta}>
                          <Text style={styles.imageSize}>
                            {formatFileSize(item.fileSize || 0)}
                          </Text>
                          <Text style={styles.imageDate}>
                            {formatDate(item.savedAt)}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.selectArrow}>›</Text>
                    </TouchableOpacity>
                    {index < savedImages.length - 1 && <View style={styles.separator} />}
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Görüntü Önizleme Modal */}
      <Modal
        visible={showImagePreviewModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowImagePreviewModal(false)}
      >
        <View style={styles.previewModalContainer}>
          <View style={styles.previewModalContent}>
            <View style={styles.previewModalHeader}>
              <Text style={styles.previewModalTitle}>Görüntü Önizleme</Text>
              <TouchableOpacity
                onPress={() => setShowImagePreviewModal(false)}
                style={styles.previewModalCloseButton}
              >
                <Text style={styles.previewModalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              showsVerticalScrollIndicator={true}
              bounces={true}
              contentContainerStyle={styles.previewScrollContent}
            >
              {currentPreviewImage && (
                <Image
                  source={{ uri: currentPreviewImage }}
                  style={styles.fullPreviewImage}
                  resizeMode="contain"
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modern Dosya Seçici Modal (FirmaCom'dan uyarlandı) */}
      <Modal
        visible={showUploadModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowUploadModal(false)}
      >
        <View style={styles.uploadModalContainer}>
          <View style={styles.uploadModalContent}>
            <View style={styles.uploadModalHeader}>
              <Text style={styles.uploadModalTitle}>Dosya Seç</Text>
              <TouchableOpacity
                onPress={() => setShowUploadModal(false)}
                style={styles.uploadModalCloseButton}
              >
                <Text style={styles.uploadModalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Seçilen dosya bilgisi */}
            {selectedFile ? (
              <View style={styles.selectedFileContainer}>
                <View style={styles.selectedFileInfo}>
                  <View style={styles.fileIconWrapper}>
                    <Text style={styles.fileIcon}>✅</Text>
                  </View>
                  <View style={styles.fileDetailsContainer}>
                    <Text style={styles.fileName}>{selectedFile.name}</Text>
                    <Text style={styles.fileSize}>
                      {formatFileSize(selectedFile.size || 0)}
                    </Text>
                  </View>
                </View>
                <View style={styles.fileActionButtons}>
                  <TouchableOpacity
                    style={styles.cancelFileButton}
                    onPress={cancelFileSelection}
                  >
                    <Text style={styles.cancelFileText}>İptal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.confirmFileButton}
                    onPress={confirmFileSelection}
                    disabled={isDocumentLoading}
                  >
                    <Text style={styles.confirmFileText}>
                      {isDocumentLoading ? 'Kaydediliyor...' : 'Kaydet'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.fileSelectionContainer}>
                {/* Ana Seçenekler */}
                <View style={styles.mainOptionsContainer}>
                  <TouchableOpacity
                    style={styles.modernOptionButton}
                    onPress={() => {
                      setShowUploadModal(false);
                      selectImage();
                    }}
                  >
                    <View style={styles.optionIconContainer}>
                      <Text style={styles.optionEmoji}>📷</Text>
                    </View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionTitle}>Galeri</Text>
                      <Text style={styles.optionSubtitle}>
                        Mevcut görüntülerden seç
                      </Text>
                    </View>
                    <Text style={styles.optionArrow}>›</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modernOptionButton}
                    onPress={() => {
                      setShowUploadModal(false);
                      takePhoto();
                    }}
                  >
                    <View style={styles.optionIconContainer}>
                      <Text style={styles.optionEmoji}>�</Text>
                    </View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionTitle}>Kamera</Text>
                      <Text style={styles.optionSubtitle}>
                        Yeni fotoğraf çek
                      </Text>
                    </View>
                    <Text style={styles.optionArrow}>›</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modernOptionButton}
                    onPress={() => {
                      setShowUploadModal(false);
                      scanDocument();
                    }}
                  >
                    <View style={styles.optionIconContainer}>
                      <Text style={styles.optionEmoji}>🔍</Text>
                    </View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionTitle}>Belge Tara</Text>
                      <Text style={styles.optionSubtitle}>
                        Döküman tarayıcısı kullan
                      </Text>
                    </View>
                    <Text style={styles.optionArrow}>›</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modernOptionButton}
                    onPress={() => {
                      setShowUploadModal(false);
                      setShowWebFileSelector(true);
                      loadAvailableFiles();
                    }}
                  >
                    <View style={styles.optionIconContainer}>
                      <Text style={styles.optionEmoji}>�</Text>
                    </View>
                    <View style={styles.optionTextContainer}>
                      <Text style={styles.optionTitle}>Dosya Sistemi</Text>
                      <Text style={styles.optionSubtitle}>
                        Cihazınızdaki dosyalar
                      </Text>
                    </View>
                    <Text style={styles.optionArrow}>›</Text>
                  </TouchableOpacity>
                </View>

                {/* Hızlı İstatistikler */}
                <View style={styles.quickStatsContainer}>
                  <View style={styles.quickStatItem}>
                    <Text style={styles.quickStatEmoji}>📁</Text>
                    <Text style={styles.quickStatText}>Tüm Dosyalar</Text>
                  </View>
                  <View style={styles.quickStatItem}>
                    <Text style={styles.quickStatEmoji}>🔒</Text>
                    <Text style={styles.quickStatText}>Güvenli</Text>
                  </View>
                  <View style={styles.quickStatItem}>
                    <Text style={styles.quickStatEmoji}>⚡</Text>
                    <Text style={styles.quickStatText}>Hızlı</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Taranmış Belgeler Modal */}
      <Modal
        visible={showScannedModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowScannedModal(false)}
      >
        <View style={styles.scannedModalContainer}>
          <View style={styles.scannedModalContent}>
            <View style={styles.scannedModalHeader}>
              <Text style={styles.scannedModalTitle}>Taranmış Belgeler</Text>
              <TouchableOpacity
                onPress={() => setShowScannedModal(false)}
                style={styles.scannedModalCloseButton}
              >
                <Text style={styles.scannedModalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {scannedDocs.length === 0 ? (
              <View style={styles.emptyScannedContainer}>
                <Text style={styles.emptyScannedIcon}>📄</Text>
                <Text style={styles.emptyScannedText}>
                  Henüz taranmış belge bulunmuyor
                </Text>
                <Text style={styles.emptyScannedSubText}>
                  Belge tarayıcı ile PDF oluşturun
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.scannedScrollContainer}>
                {scannedDocs.map((doc, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.scannedDocItem}
                    onPress={() => {
                      // Taranmış belgeyi seç
                      setSelectedFile({
                        name: doc.name,
                        uri: doc.path,
                        type: 'application/pdf',
                        size: doc.size,
                      });
                      setShowScannedModal(false);
                    }}
                  >
                    <View style={styles.scannedDocIcon}>
                      <Text style={styles.scannedDocEmoji}>📄</Text>
                    </View>
                    <View style={styles.scannedDocInfo}>
                      <Text style={styles.scannedDocName}>{doc.name}</Text>
                      <Text style={styles.scannedDocSize}>
                        {formatFileSize(doc.size)}
                      </Text>
                    </View>
                    <Text style={styles.scannedDocArrow}>›</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* WebView Tabanlı Dosya Seçici Modal */}
      <Modal
        visible={showWebFileSelector}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowWebFileSelector(false)}
      >
        <View style={styles.webFileSelectorContainer}>
          <View style={styles.webFileSelectorContent}>
            <View style={styles.webFileSelectorHeader}>
              <Text style={styles.webFileSelectorTitle}>Dosya Seç</Text>
              <TouchableOpacity
                onPress={() => setShowWebFileSelector(false)}
                style={styles.webFileSelectorCloseButton}
              >
                <Text style={styles.webFileSelectorCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.fileListContainer}>
              {availableFiles.length === 0 ? (
                <View style={styles.emptyFileContainer}>
                  <Text style={styles.emptyFileIcon}>📂</Text>
                  <Text style={styles.emptyFileText}>
                    Henüz dosya bulunamadı
                  </Text>
                  <Text style={styles.emptyFileSubText}>
                    Belgelerinizi cihaza kaydedin
                  </Text>
                </View>
              ) : (
                availableFiles.map((file, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.fileListItem}
                    onPress={() => selectFileFromList(file)}
                  >
                    <View style={styles.fileListIcon}>
                      <Text style={styles.fileListEmoji}>{file.icon}</Text>
                    </View>
                    <View style={styles.fileListInfo}>
                      <Text style={styles.fileListName} numberOfLines={1}>
                        {file.displayName}
                      </Text>
                      <Text style={styles.fileListSize}>
                        {formatFileSize(file.size)}
                      </Text>
                      <Text style={styles.fileListPath} numberOfLines={1}>
                        {file.path}
                      </Text>
                    </View>
                    <Text style={styles.fileListArrow}>›</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <View style={styles.webFileSelectorFooter}>
              <TouchableOpacity
                style={styles.refreshFilesButton}
                onPress={loadAvailableFiles}
              >
                <Text style={styles.refreshFilesText}>🔄 Yenile</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* PDF Görüntüleme Modal - Geçici Devre Dışı */}
      {/*
      <Modal
        visible={showPdfModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPdfModal(false)}
      >
        <View style={styles.pdfModalContainer}>
          <View style={styles.pdfModalContent}>
            <View style={styles.pdfModalHeader}>
              <Text style={styles.pdfModalTitle}>PDF Görüntüleyici</Text>
              <TouchableOpacity
                onPress={() => setShowPdfModal(false)}
                style={styles.pdfModalCloseButton}
              >
                <Text style={styles.pdfModalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {currentPdfPath && (
              <Pdf
                source={{uri: currentPdfPath, cache: true}}
                onLoadComplete={(numberOfPages,filePath) => {
                  console.log(`Number of pages: ${numberOfPages}`);
                }}
                onPageChanged={(page,numberOfPages) => {
                  console.log(`Current page: ${page}`);
                }}
                onError={(error) => {
                  console.log(error);
                  Alert.alert('Hata', 'PDF yüklenemedi');
                }}
                onPressLink={(uri) => {
                  console.log(`Link pressed: ${uri}`);
                }}
                style={styles.pdfViewer}
              />
            )}
          </View>
        </View>
      </Modal>
      */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  // Smart Header
  smartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(20),
    paddingTop: Platform.OS === 'ios' ? verticalScale(60) : verticalScale(40),
    paddingBottom: verticalScale(20),
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e5e9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appIcon: {
    width: scale(40),
    height: scale(40),
    backgroundColor: '#4A90E2',
    borderRadius: moderateScale(8),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  appIconText: {
    fontSize: scale(20),
  },
  appTitle: {
    fontSize: scale(24),
    fontWeight: '600',
    color: '#2c3e50',
  },

  // Add Document Card
  addDocumentCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: scale(20),
    marginTop: verticalScale(20),
    borderRadius: moderateScale(16),
    padding: scale(30),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  addDocumentIcon: {
    width: scale(80),
    height: scale(80),
    backgroundColor: '#FDB94E',
    borderRadius: moderateScale(40),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(20),
  },
  addDocumentIconText: {
    fontSize: scale(40),
  },
  addDocumentTitle: {
    fontSize: scale(24),
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: verticalScale(8),
  },
  addDocumentSubtitle: {
    fontSize: scale(16),
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: scale(22),
    marginBottom: verticalScale(25),
  },
  addDocumentButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: scale(40),
    paddingVertical: verticalScale(12),
    borderRadius: moderateScale(25),
  },
  addDocumentButtonText: {
    color: '#ffffff',
    fontSize: scale(16),
    fontWeight: '600',
  },

  // Section Container
  sectionContainer: {
    marginHorizontal: scale(20),
    marginTop: verticalScale(30),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: verticalScale(15),
  },
  sectionTitle: {
    fontSize: scale(20),
    fontWeight: '600',
    color: '#2c3e50',
  },
  sectionViewAll: {
    fontSize: scale(16),
    color: '#4A90E2',
    fontWeight: '500',
  },

  // Recent Documents
  recentDocuments: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(12),
    overflow: 'hidden',
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: scale(16),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  documentItemIcon: {
    width: scale(40),
    height: scale(40),
    backgroundColor: '#e8f4fd',
    borderRadius: moderateScale(20),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  documentItemEmoji: {
    fontSize: scale(20),
  },
  documentItemInfo: {
    flex: 1,
  },
  documentItemName: {
    fontSize: scale(16),
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: verticalScale(4),
  },
  documentItemMeta: {
    fontSize: scale(12),
    color: '#7f8c8d',
    marginBottom: verticalScale(2),
  },
  documentItemDate: {
    fontSize: scale(11),
    color: '#95a5a6',
  },
  documentItemStatus: {
    width: scale(20),
    height: scale(20),
    backgroundColor: '#27ae60',
    borderRadius: moderateScale(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  documentItemStatusText: {
    color: '#ffffff',
    fontSize: scale(12),
    fontWeight: 'bold',
  },

  // Empty State
  emptyStateContainer: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(12),
    padding: scale(40),
    alignItems: 'center',
  },
  emptyStateIcon: {
    fontSize: scale(50),
    marginBottom: verticalScale(15),
  },
  emptyStateText: {
    fontSize: scale(18),
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: verticalScale(8),
  },
  emptyStateSubtext: {
    fontSize: scale(14),
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: scale(20),
  },

  // PDF Creation Card
  pdfCreationCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: scale(20),
    marginTop: verticalScale(20),
    marginBottom: verticalScale(30),
    borderRadius: moderateScale(12),
    padding: scale(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  pdfCreationContent: {
    alignItems: 'center',
  },
  pdfCreationTitle: {
    fontSize: scale(18),
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: verticalScale(8),
  },
  pdfCreationSubtitle: {
    fontSize: scale(14),
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: verticalScale(20),
  },
  pdfCreationButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: scale(30),
    paddingVertical: verticalScale(12),
    borderRadius: moderateScale(20),
  },
  pdfCreationButtonText: {
    color: '#ffffff',
    fontSize: scale(16),
    fontWeight: '600',
  },

  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: verticalScale(20),
  },
  descriptionText: {
    color: '#34495e',
    fontSize: scale(16),
    lineHeight: scale(24),
    textAlign: 'center',
    marginBottom: verticalScale(30),
    backgroundColor: '#ffffff',
    padding: scale(20),
    borderRadius: moderateScale(15),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  // Steps Container
  stepsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(20),
    paddingHorizontal: scale(20),
    paddingVertical: verticalScale(20),
    marginBottom: verticalScale(25),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: scale(45),
    height: scale(45),
    borderRadius: moderateScale(22.5),
    backgroundColor: '#ecf0f1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(8),
    borderWidth: 2,
    borderColor: '#bdc3c7',
  },
  activeStepCircle: {
    backgroundColor: '#3498db',
    borderColor: '#3498db',
  },
  completedStepCircle: {
    backgroundColor: '#27ae60',
    borderColor: '#27ae60',
  },
  stepNumber: {
    color: '#7f8c8d',
    fontSize: scale(18),
    fontWeight: '600',
  },
  activeStepNumber: {
    color: '#ffffff',
  },
  stepCheckIcon: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: 'bold',
  },
  stepLabel: {
    color: '#7f8c8d',
    fontSize: scale(12),
    fontWeight: '600',
    textAlign: 'center',
  },
  activeStepLabel: {
    color: '#3498db',
    fontWeight: '700',
  },
  completedStepLabel: {
    color: '#27ae60',
    fontWeight: '700',
  },
  // Current Step Info
  currentStepInfo: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(15),
    padding: scale(20),
    marginBottom: verticalScale(25),
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  currentStepTitle: {
    color: '#2c3e50',
    fontSize: scale(18),
    fontWeight: '700',
    marginBottom: verticalScale(8),
  },
  currentStepDescription: {
    color: '#7f8c8d',
    fontSize: scale(15),
    lineHeight: scale(22),
    fontWeight: '500',
  },
  // Operation Container
  currentOperationContainer: {
    marginBottom: verticalScale(30),
  },
  compactOperationBlock: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(20),
    padding: scale(25),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  compactOperationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(20),
  },
  compactOperationIcon: {
    width: scale(50),
    height: scale(50),
    backgroundColor: '#3498db',
    borderRadius: moderateScale(25),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(15),
  },
  compactBlockIconText: {
    fontSize: scale(24),
  },
  compactOperationInfo: {
    flex: 1,
  },
  compactOperationTitle: {
    fontSize: scale(20),
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: verticalScale(5),
  },
  compactOperationSubtitle: {
    fontSize: scale(15),
    color: '#7f8c8d',
    fontWeight: '500',
  },
  compactOperationActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: scale(12),
    flexWrap: 'wrap',
  },
  compactActionButton: {
    backgroundColor: '#3498db',
    borderRadius: moderateScale(12),
    paddingHorizontal: scale(20),
    paddingVertical: scale(12),
    minWidth: scale(90),
    shadowColor: '#3498db',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  removeButton: {
    backgroundColor: '#e74c3c',
    paddingHorizontal: scale(15),
  },
  compactActionText: {
    color: '#ffffff',
    fontSize: scale(14),
    fontWeight: '600',
    textAlign: 'center',
  },
  compactRemoveText: {
    color: '#ffffff',
    fontSize: scale(16),
    fontWeight: 'bold',
    textAlign: 'center',
  },
  // Image Preview
  imagePreviewContainer: {
    alignItems: 'center',
    marginBottom: verticalScale(20),
  },
  previewImage: {
    width: width - scale(90),
    height: verticalScale(180),
    borderRadius: moderateScale(15),
    resizeMode: 'cover',
  },
  saveImageButton: {
    backgroundColor: '#27ae60',
    borderRadius: moderateScale(15),
    paddingVertical: verticalScale(15),
    paddingHorizontal: scale(30),
    alignItems: 'center',
    marginTop: verticalScale(15),
    shadowColor: '#27ae60',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  saveImageText: {
    color: '#ffffff',
    fontSize: scale(18),
    fontWeight: '700',
  },
  // Statistics
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(20),
    padding: scale(25),
    marginBottom: verticalScale(25),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: scale(28),
    fontWeight: '700',
    color: '#3498db',
    marginBottom: verticalScale(8),
  },
  statLabel: {
    fontSize: scale(14),
    color: '#7f8c8d',
    textAlign: 'center',
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#ecf0f1',
    marginHorizontal: scale(25),
  },

  // Quick Access Styles
  quickAccessContainer: {
    marginHorizontal: scale(20),
    marginTop: verticalScale(20),
    marginBottom: verticalScale(30),
  },
  quickAccessButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(20),
    padding: scale(20),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  quickAccessIcon: {
    backgroundColor: '#3498db',
    borderRadius: moderateScale(25),
    padding: scale(12),
    marginRight: scale(15),
  },
  quickAccessEmoji: {
    fontSize: scale(24),
  },
  quickAccessInfo: {
    flex: 1,
  },
  quickAccessTitle: {
    fontSize: scale(18),
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: verticalScale(3),
  },
  quickAccessSubtitle: {
    fontSize: scale(14),
    color: '#7f8c8d',
    fontWeight: '500',
  },
  quickAccessArrow: {
    fontSize: scale(24),
    color: '#3498db',
    fontWeight: 'bold',
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(44, 62, 80, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(25),
    width: '100%',
    maxHeight: '85%',
    minHeight: '60%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#3498db',
    paddingHorizontal: scale(25),
    paddingVertical: verticalScale(20),
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: '700',
  },
  modalCloseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: moderateScale(20),
    width: scale(40),
    height: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: 'bold',
  },
  // File Options Modal
  fileOptionsModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(25),
    width: '100%',
    maxHeight: '50%',
    minHeight: '35%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  fileOptionsContainer: {
    padding: scale(25),
  },
  fileOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: verticalScale(20),
  },
  fileOptionIcon: {
    width: scale(50),
    height: scale(50),
    backgroundColor: '#ecf0f1',
    borderRadius: moderateScale(25),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(15),
  },
  fileOptionIconText: {
    fontSize: scale(24),
  },
  fileOptionInfo: {
    flex: 1,
  },
  fileOptionTitle: {
    fontSize: scale(18),
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: verticalScale(4),
  },
  fileOptionSubtitle: {
    fontSize: scale(14),
    color: '#7f8c8d',
    fontWeight: '500',
  },
  fileOptionArrow: {
    fontSize: scale(24),
    color: '#3498db',
    fontWeight: 'bold',
  },
  fileOptionSeparator: {
    height: 1,
    backgroundColor: '#ecf0f1',
    marginVertical: verticalScale(5),
  },
  // File Icon Container
  fileIconContainer: {
    width: scale(60),
    height: scale(60),
    backgroundColor: '#ecf0f1',
    borderRadius: moderateScale(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(20),
  },
  fileIconText: {
    fontSize: scale(30),
  },
  loadingContainer: {
    padding: scale(50),
    alignItems: 'center',
  },
  loadingText: {
    fontSize: scale(18),
    color: '#7f8c8d',
    fontWeight: '600',
  },
  emptyContainer: {
    padding: scale(50),
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: scale(70),
    marginBottom: verticalScale(20),
  },
  emptyText: {
    fontSize: scale(18),
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: verticalScale(8),
    fontWeight: '600',
  },
  emptySubText: {
    fontSize: scale(15),
    color: '#7f8c8d',
    textAlign: 'center',
    fontWeight: '500',
  },
  // Image List Styles
  imageScrollContainer: {
    flex: 1,
    maxHeight: verticalScale(400),
    paddingHorizontal: scale(20),
  },
  imageScrollContent: {
    flexGrow: 1,
    paddingVertical: verticalScale(20),
    paddingBottom: verticalScale(30),
  },
  imageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(15),
    padding: scale(20),
    marginVertical: verticalScale(8),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  thumbnailImage: {
    width: scale(60),
    height: scale(60),
    borderRadius: moderateScale(12),
    marginRight: scale(20),
  },
  imageInfo: {
    flex: 1,
  },
  imageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: verticalScale(10),
  },
  imageDetails: {
    flex: 1,
  },
  imageName: {
    fontSize: scale(16),
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: verticalScale(4),
  },
  imageType: {
    fontSize: scale(13),
    color: '#3498db',
    fontWeight: '500',
  },
  imageMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  imageSize: {
    fontSize: scale(13),
    color: '#7f8c8d',
    fontWeight: '500',
  },
  imageDate: {
    fontSize: scale(13),
    color: '#7f8c8d',
    fontWeight: '500',
  },
  selectArrow: {
    fontSize: scale(24),
    color: '#3498db',
    fontWeight: 'bold',
  },
  separator: {
    height: verticalScale(8),
  },
  // Preview Modal
  previewModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(44, 62, 80, 0.9)',
    paddingHorizontal: scale(20),
    paddingVertical: verticalScale(40),
    marginTop: Platform.OS === 'ios' ? verticalScale(50) : verticalScale(30),
  },
  previewModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(25),
    width: '100%',
    height: '85%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  previewModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: scale(20),
    backgroundColor: '#3498db',
  },
  previewModalTitle: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: '700',
  },
  previewModalCloseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: moderateScale(20),
    width: scale(40),
    height: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewModalCloseText: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: 'bold',
  },
  previewScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: verticalScale(30),
  },
  fullPreviewImage: {
    width: width - scale(80),
    height: height * 0.6,
    borderRadius: moderateScale(15),
  },

  // Modern Upload Modal Styles
  uploadModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  },
  uploadModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(25),
    width: '95%',
    maxHeight: '80%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  uploadModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: scale(20),
    backgroundColor: '#3498db',
  },
  uploadModalTitle: {
    color: '#ffffff',
    fontSize: scale(22),
    fontWeight: '700',
  },
  uploadModalCloseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: moderateScale(20),
    width: scale(40),
    height: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadModalCloseText: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: 'bold',
  },

  // Selected File Container
  selectedFileContainer: {
    padding: scale(25),
  },
  selectedFileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: moderateScale(15),
    padding: scale(20),
    marginBottom: verticalScale(20),
    borderWidth: 2,
    borderColor: '#27ae60',
  },
  fileIconWrapper: {
    backgroundColor: '#27ae60',
    borderRadius: moderateScale(25),
    padding: scale(10),
    marginRight: scale(15),
  },
  fileIcon: {
    fontSize: scale(20),
  },
  fileDetailsContainer: {
    flex: 1,
  },
  fileName: {
    fontSize: scale(16),
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: verticalScale(5),
  },
  fileSize: {
    fontSize: scale(14),
    color: '#7f8c8d',
    fontWeight: '500',
  },
  fileActionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelFileButton: {
    backgroundColor: '#e74c3c',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(25),
    flex: 0.45,
  },
  cancelFileText: {
    color: '#ffffff',
    fontSize: scale(16),
    fontWeight: '700',
    textAlign: 'center',
  },
  confirmFileButton: {
    backgroundColor: '#27ae60',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(25),
    flex: 0.45,
  },
  confirmFileText: {
    color: '#ffffff',
    fontSize: scale(16),
    fontWeight: '700',
    textAlign: 'center',
  },

  // File Selection Container
  fileSelectionContainer: {
    padding: scale(25),
  },
  mainOptionsContainer: {
    marginBottom: verticalScale(25),
  },
  modernOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: moderateScale(18),
    padding: scale(20),
    marginBottom: verticalScale(15),
    borderWidth: 1,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  optionIconContainer: {
    backgroundColor: '#3498db',
    borderRadius: moderateScale(25),
    padding: scale(12),
    marginRight: scale(15),
  },
  optionEmoji: {
    fontSize: scale(24),
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: scale(18),
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: verticalScale(3),
  },
  optionSubtitle: {
    fontSize: scale(14),
    color: '#7f8c8d',
    fontWeight: '500',
  },
  optionArrow: {
    fontSize: scale(20),
    color: '#3498db',
    fontWeight: 'bold',
  },

  // Quick Stats
  quickStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#f8f9fa',
    borderRadius: moderateScale(15),
    padding: scale(20),
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  quickStatItem: {
    alignItems: 'center',
  },
  quickStatEmoji: {
    fontSize: scale(24),
    marginBottom: verticalScale(8),
  },
  quickStatText: {
    fontSize: scale(12),
    color: '#7f8c8d',
    fontWeight: '600',
    textAlign: 'center',
  },

  // Scanned Modal Styles
  scannedModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  },
  scannedModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(25),
    width: '95%',
    maxHeight: '80%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  scannedModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: scale(20),
    backgroundColor: '#27ae60',
  },
  scannedModalTitle: {
    color: '#ffffff',
    fontSize: scale(22),
    fontWeight: '700',
  },
  scannedModalCloseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: moderateScale(20),
    width: scale(40),
    height: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannedModalCloseText: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: 'bold',
  },

  // Empty Scanned Container
  emptyScannedContainer: {
    padding: scale(40),
    alignItems: 'center',
  },
  emptyScannedIcon: {
    fontSize: scale(60),
    marginBottom: verticalScale(20),
  },
  emptyScannedText: {
    fontSize: scale(18),
    fontWeight: '700',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: verticalScale(10),
  },
  emptyScannedSubText: {
    fontSize: scale(14),
    color: '#7f8c8d',
    textAlign: 'center',
  },

  // Scanned Document List
  scannedScrollContainer: {
    maxHeight: verticalScale(400),
  },
  scannedDocItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: scale(20),
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  scannedDocIcon: {
    backgroundColor: '#f39c12',
    borderRadius: moderateScale(20),
    padding: scale(10),
    marginRight: scale(15),
  },
  scannedDocEmoji: {
    fontSize: scale(20),
  },
  scannedDocInfo: {
    flex: 1,
  },
  scannedDocName: {
    fontSize: scale(16),
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: verticalScale(3),
  },
  scannedDocSize: {
    fontSize: scale(14),
    color: '#7f8c8d',
  },
  scannedDocArrow: {
    fontSize: scale(20),
    color: '#27ae60',
    fontWeight: 'bold',
  },

  // WebView File Selector Styles
  webFileSelectorContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(20),
  },
  webFileSelectorContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(25),
    width: '95%',
    maxHeight: '85%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  webFileSelectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: scale(20),
    backgroundColor: '#e67e22',
  },
  webFileSelectorTitle: {
    color: '#ffffff',
    fontSize: scale(22),
    fontWeight: '700',
  },
  webFileSelectorCloseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: moderateScale(20),
    width: scale(40),
    height: scale(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  webFileSelectorCloseText: {
    color: '#ffffff',
    fontSize: scale(20),
    fontWeight: 'bold',
  },

  // File List Styles
  fileListContainer: {
    maxHeight: verticalScale(450),
    paddingHorizontal: scale(15),
  },
  emptyFileContainer: {
    padding: scale(50),
    alignItems: 'center',
  },
  emptyFileIcon: {
    fontSize: scale(60),
    marginBottom: verticalScale(20),
  },
  emptyFileText: {
    fontSize: scale(18),
    fontWeight: '700',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: verticalScale(10),
  },
  emptyFileSubText: {
    fontSize: scale(14),
    color: '#7f8c8d',
    textAlign: 'center',
  },
  fileListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: scale(15),
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    backgroundColor: '#ffffff',
    marginVertical: verticalScale(2),
    borderRadius: moderateScale(10),
  },
  fileListIcon: {
    backgroundColor: '#f8f9fa',
    borderRadius: moderateScale(20),
    padding: scale(10),
    marginRight: scale(15),
  },
  fileListEmoji: {
    fontSize: scale(20),
  },
  fileListInfo: {
    flex: 1,
  },
  fileListName: {
    fontSize: scale(16),
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: verticalScale(3),
  },
  fileListSize: {
    fontSize: scale(12),
    color: '#7f8c8d',
    marginBottom: verticalScale(2),
  },
  fileListPath: {
    fontSize: scale(11),
    color: '#95a5a6',
    fontStyle: 'italic',
  },
  fileListArrow: {
    fontSize: scale(20),
    color: '#e67e22',
    fontWeight: 'bold',
  },

  // Footer Styles
  webFileSelectorFooter: {
    padding: scale(20),
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
  },
  refreshFilesButton: {
    backgroundColor: '#e67e22',
    borderRadius: moderateScale(12),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(20),
    alignItems: 'center',
  },
  refreshFilesText: {
    color: '#ffffff',
    fontSize: scale(16),
    fontWeight: '700',
  },

  // PDF Create Container Styles
  pdfCreateContainer: {
    marginHorizontal: scale(20),
    marginTop: verticalScale(15),
    marginBottom: verticalScale(30),
  },
  pdfCreateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e74c3c',
    borderRadius: moderateScale(20),
    padding: scale(20),
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#c0392b',
  },
  pdfCreateIcon: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(25),
    padding: scale(12),
    marginRight: scale(15),
  },
  pdfCreateEmoji: {
    fontSize: scale(24),
  },
  pdfCreateInfo: {
    flex: 1,
  },
  pdfCreateTitle: {
    fontSize: scale(18),
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: verticalScale(3),
  },
  pdfCreateSubtitle: {
    fontSize: scale(14),
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  pdfCreateArrow: {
    fontSize: scale(24),
    color: '#ffffff',
    fontWeight: 'bold',
  },

  // PDF Modal Styles
  pdfModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(30),
    marginTop: Platform.OS === 'ios' ? verticalScale(40) : verticalScale(20),
  },
  pdfModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: moderateScale(15),
    width: '100%',
    height: '90%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  pdfModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: scale(15),
    backgroundColor: '#e74c3c',
  },
  pdfModalTitle: {
    color: '#ffffff',
    fontSize: scale(18),
    fontWeight: '700',
  },
  pdfModalCloseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: moderateScale(20),
    width: scale(35),
    height: scale(35),
    justifyContent: 'center',
    alignItems: 'center',
  },
  pdfModalCloseText: {
    color: '#ffffff',
    fontSize: scale(18),
    fontWeight: 'bold',
  },
  pdfViewer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
});

export default HomeScreen;
