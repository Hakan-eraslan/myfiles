import { StyleSheet, Text, View, TouchableOpacity, Image, Alert, ScrollView, Modal, Dimensions, TouchableWithoutFeedback, Platform } from 'react-native'
import { scale, verticalScale, moderateScale } from '../../utils/Responsive';
import React, { useState } from 'react'
import LinearGradient from 'react-native-linear-gradient';
import DocumentScanner from 'react-native-document-scanner-plugin';
import { useNavigation } from '@react-navigation/native';


import RNFS from 'react-native-fs';
import jsPDF from 'jspdf';
import Share from 'react-native-share';

const { width, height } = Dimensions.get('window');

export default function ScanDocument({ route }) {
  const navigation = useNavigation();
  const [scannedImages, setScannedImages] = useState([]);
  const [pdfPath, setPdfPath] = useState(null);
  const [error, setError] = useState(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [zoomed, setZoomed] = useState(false);

  // SigininDocumentsScreen'den gelen belge bilgileri
  const documentName = route?.params?.documentName || 'taranan_belgeler';
  const sanitizedDocumentName = documentName
    .replace(/[ıİĞğÜüŞşÖöÇç]/g, (char) => {
      const map = {
        'ı': 'i', 'İ': 'I', 'Ğ': 'G', 'ğ': 'g',
        'Ü': 'U', 'ü': 'u', 'Ş': 'S', 'ş': 's',
        'Ö': 'O', 'ö': 'o', 'Ç': 'C', 'ç': 'c'
      };
      return map[char] || char;
    })
    .replace(/[^a-zA-Z0-9\s]/g, '') // Özel karakterleri kaldır
    .replace(/\s+/g, '_') // Boşlukları _ ile değiştir
    .toLowerCase();

  const handleScan = async () => {
    try {
      const result = await DocumentScanner.scanDocument();
      let newImages = [];
      if (result && result.scannedImages) {
        if (Array.isArray(result.scannedImages)) {
          newImages = result.scannedImages;
        } else if (typeof result.scannedImages === 'string') {
          newImages = [result.scannedImages];
        }
      }
      if (newImages.length > 0) {
        setScannedImages(prev => [...prev, ...newImages]);
        setError(null);
        setPdfPath(null);
      }
    } catch (e) {
      setError('Belge tarama iptal edildi veya hata oluştu.');
    }
  };

  const handleRemoveImage = (idx) => {
    setScannedImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handlePreview = (img) => {
    setPreviewImage(img);
    setPreviewVisible(true);
    setZoomed(false);
  };

  const handleDoubleTap = (() => {
    let lastTap = null;
    return () => {
      const now = Date.now();
      if (lastTap && (now - lastTap) < 350) {
        setZoomed(z => !z);
      }
      lastTap = now;
    };
  })();

  const handleCreatePdf = async () => {
    if (!scannedImages.length) {
      Alert.alert('Uyarı', 'Önce en az bir belge ekleyin!');
      return;
    }
    try {
      // Benzersiz dosya adı oluşturma fonksiyonu
      const generateUniqueFileName = async (baseName) => {
        // Platform bazlı güvenli scan klasörü
        let scanPath;
        if (Platform.OS === 'ios') {
          scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
        } else {
          scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
        }
        
                        
        // Klasör yoksa oluştur
        try {
          const exists = await RNFS.exists(scanPath);
                    
          if (!exists) {
                        await RNFS.mkdir(scanPath);
                      } else {
                      }
        } catch (mkdirError) {
                    
          // Fallback: DocumentDirectoryPath'i direkt kullan
                    scanPath = RNFS.DocumentDirectoryPath;
        }
        
        let fileName = baseName;
        let counter = 0;
        let filePath = `${scanPath}/${fileName}.pdf`;
        
        // Dosya varsa sayaç ekleyerek yeni isim oluştur
        while (await RNFS.exists(filePath)) {
          counter++;
          fileName = `${baseName}(${counter})`;
          filePath = `${scanPath}/${fileName}.pdf`;
        }
        
                        
        return { fileName, filePath };
      };

      // Dosya adını dinamik olarak belirle ve benzersiz hale getir
      const baseFileName = sanitizedDocumentName || 'taranan_belgeler';
      const { fileName: uniqueFileName, filePath: targetPath } = await generateUniqueFileName(baseFileName);
      
                        
      // jsPDF ile PDF oluştur
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Her resmi PDF'e ekle
      for (let i = 0; i < scannedImages.length; i++) {
        const imagePath = scannedImages[i];
        
        try {
          // Resmin base64 verisini al
          const imageData = await RNFS.readFile(imagePath, 'base64');
          
          if (i > 0) {
            // İlk sayfadan sonraki sayfalar için yeni sayfa ekle
            pdf.addPage();
          }

          // Resim formatını belirle
          const imageFormat = imagePath.toLowerCase().includes('.png') ? 'PNG' : 'JPEG';
          const dataUrl = `data:image/${imageFormat.toLowerCase()};base64,${imageData}`;
          
          // Resmi PDF'e ekle - A4 sayfaya uygun boyutlarda
          pdf.addImage(dataUrl, imageFormat, 10, 10, 190, 277); // A4 boyutuna uygun (210x297mm'den 10mm margin)

                  } catch (imageError) {
                    throw new Error(`Resim ${i + 1} işlenirken hata: ${imageError.message}`);
        }
      }

      // PDF'i base64 string olarak al
            const pdfBase64 = pdf.output('datauristring').split(',')[1]; // data:application/pdf;base64, kısmını çıkar
      
      // Base64 stringi dosyaya yaz
      await RNFS.writeFile(targetPath, pdfBase64, 'base64');
      
            
      // Dosya boyutunu al
      let fileSize = 0;
      if (await RNFS.exists(targetPath)) {
        const stat = await RNFS.stat(targetPath);
        fileSize = stat.size;
              }
      
      setPdfPath(targetPath);

      // SigininDocumentsScreen'e PDF bilgileriyle geri dön
      navigation.navigate('SigininDocumentsScreen', {
        documentId: route.params?.documentId,
        scannedPdfPath: targetPath,
        scannedPdfName: `${uniqueFileName}.pdf`,
        scannedPdfSize: fileSize
      });
      
                } catch (e) {
            setError('PDF oluşturulamadı: ' + (e?.message || e));
    }
  };  return (
    <LinearGradient
      colors={['#1b46b5ff', '#711EA2', '#1149D3']}
      locations={[0, 0.6, 1]}
      start={{ x: 0, y: 0.3 }}
      end={{ x: 1, y: 1 }}
      style={{ flex: 1 }}
      
    >
      <View>
        <TouchableOpacity
                           style={styles.backButton}
                            onPress={() => navigation.goBack()}
                             >
                               <Image source={require('../../Assets/back.png')} style={styles.backButtonIcon} />
                            </TouchableOpacity>
        </View> 
      <View style={styles.headerContainer}>
       
        <Text style={styles.headerTitle}>Belge Tarama</Text>
        <Text style={styles.headerSubtitle}>
          {documentName ? `${documentName} - Belgelerinizi ekleyin ve PDF olarak kaydedin` : 'Belgelerinizi ekleyin, önizleyin ve PDF olarak kaydedin'}
        </Text>
      </View>
    
      <View style={styles.container}>
        {/* Yatay kaydırmalı kartlar ve + butonu */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
          {scannedImages.map((img, i) => (
            <View key={i} style={styles.cardShadowLarge}>
              <TouchableOpacity onPress={() => handlePreview(img)}>
                <Image source={{ uri: img }} style={styles.previewLarge} resizeMode="cover" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.removeButtonLarge} onPress={() => handleRemoveImage(i)}>
                <Text style={styles.removeButtonText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.addButtonLarge} onPress={handleScan}>
            <Text style={styles.addButtonTextLarge}>+</Text>
          </TouchableOpacity>
        </ScrollView>
        {/* PDF'e Dönüştür butonu */}
        {/* PDF butonunu ekranın altına sabitle */}
        <View style={styles.pdfButtonContainer}>
          <TouchableOpacity style={styles.pdfButtonFixed} onPress={handleCreatePdf}>
            <Text style={styles.pdfButtonText}>PDF'e Dönüştür</Text>
          </TouchableOpacity>
        </View>
        
      </View>
      {/* Resim önizleme modalı */}
      <Modal visible={previewVisible} transparent animationType="fade" onRequestClose={() => setPreviewVisible(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableOpacity style={styles.modalClose} onPress={() => setPreviewVisible(false)}>
            <Text style={{fontSize:32, color:'#fff'}}>✕</Text>
          </TouchableOpacity>
          <TouchableWithoutFeedback onPress={handleDoubleTap}>
            <View style={{flex:1, justifyContent:'center', alignItems:'center', width:'100%'}}>
              <Image
                source={{ uri: previewImage }}
                style={zoomed ? styles.fullImageZoomed : styles.fullImageZoom}
                resizeMode="contain"
              />
            </View>
          </TouchableWithoutFeedback>
        </View>
      </Modal>
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  headerContainer: {
    alignItems: 'center',
    marginTop: verticalScale(70),

  },
  backButton: {
   position: 'absolute',
   left: scale(15),
   top: Platform.OS === 'ios' ? verticalScale(65) : verticalScale(65),
backgroundColor: 'rgba(255,255,255,0.2)',
width: scale(40),
height: scale(40),
borderRadius: moderateScale(20),
justifyContent: 'center',
alignItems: 'center',

  },
  backButtonIcon: {
    width: scale(20),
    height: scale(20),

  },
  headerTitle: {
    fontSize: scale(24),
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: verticalScale(8),
    letterSpacing: 1,
  },
  headerSubtitle: {
    color: '#e0e0e0',
    fontSize: scale(14),

    textAlign: 'center',
    paddingHorizontal: scale(18),
    marginTop: verticalScale(16),
  
  },
  container: {
  
    alignItems: 'center',
    paddingHorizontal: scale(6),
    justifyContent: 'flex-start',
    width: '100%',
    marginTop: verticalScale(50),
  },
  horizontalList: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: verticalScale(10),
    paddingHorizontal: scale(6),
  },
  contentsImageContainer:
  {
    
  },
  cardShadowLarge: {
    backgroundColor: '#fff',
    borderRadius: scale(16),
    marginRight: scale(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.13,
    shadowRadius: 8,
    elevation: 6,
    position: 'relative',
  },
  previewLarge: {
    width: scale(250),
    height: verticalScale(350),
    borderRadius: scale(16),
  },
  removeButtonLarge: {
    position: 'absolute',
    top: scale(6),
    right: scale(6),
    backgroundColor: '#ff4444',
    borderRadius: scale(12),
    width: scale(28),
    height: scale(28),
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  removeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButtonLarge: {
    width: scale(200),
    height: verticalScale(350),
    borderRadius: scale(16),
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#396be8',
    marginRight: scale(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.13,
    shadowRadius: 8,
    elevation: 6,
  },
  addButtonTextLarge: {
    color: '#396be8',
    fontSize: scale(48),
    fontWeight: 'bold',
    lineHeight: scale(60),
  },
  pdfButtonContainer: {
    marginTop:verticalScale(90)
  },
  pdfButtonFixed: {
    backgroundColor: '#28a745',
    paddingVertical: verticalScale(14),
    paddingHorizontal: scale(48),
    borderRadius: scale(28),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 8,
  },
  pdfButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: scale(18),
    letterSpacing: 0.5,
  },
  successText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 15,
    backgroundColor: '#28a745',
    padding: 8,
    borderRadius: 8,
    textAlign: 'center',
  },
  error: {
    color: 'red',
    marginTop: 16,
    fontSize: 15,
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 8,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImageZoom: {
    width: width * 0.98,
    height: height * 0.8,
    borderRadius: 22,
    marginTop: 10,
  },
  fullImageZoomed: {
    width: width * 1.8,
    height: height * 1.5,
    borderRadius: 22,
    marginTop: 10,
  },
  modalClose: {
    position: 'absolute',
    top: 40,
    right: 24,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});