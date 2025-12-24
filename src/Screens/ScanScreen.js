import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    Text,
    View,
    TouchableOpacity,
    Image,
    Alert,
    ScrollView,
    Modal,
    Dimensions,
    Platform,
    FlatList
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { scale, verticalScale, moderateScale } from '../utils/Responsive';
import { useNavigation } from '@react-navigation/native';
import { pick, types } from '@react-native-documents/picker';
import RNFS from 'react-native-fs';
import DocumentScanner from 'react-native-document-scanner-plugin';
import UploadScreen from '../Companents/DocumentsScreen/UploadScreen';

const { width, height } = Dimensions.get('window');

export default function ScanScreen() {
    const navigation = useNavigation();
    const [scannedDocs, setScannedDocs] = useState([]);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [previewDoc, setPreviewDoc] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [selectedDocForUpload, setSelectedDocForUpload] = useState(null);

    // Taranmış belgeleri yükle
    const loadScannedDocuments = async () => {
        try {
            setIsLoading(true);

            // Platform bazlı scan klasörü
            let scanPath;
            if (Platform.OS === 'ios') {
                scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
            } else {
                scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
            }

            // Klasör var mı kontrol et
            const exists = await RNFS.exists(scanPath);

            if (!exists) {
                try {
                    await RNFS.mkdir(scanPath);
                } catch (mkdirError) {
                    // Fallback: Ana klasörde ara
                    scanPath = RNFS.DocumentDirectoryPath;
                }
            }

            // Klasördeki dosyaları oku
            const files = await RNFS.readDir(scanPath);

            // Sadece PDF dosyalarını filtrele
            const pdfFiles = files
                .filter(file => file.name.toLowerCase().endsWith('.pdf'))
                .map(file => ({
                    name: file.name,
                    uri: `file://${file.path}`,
                    size: file.size,
                    date: file.mtime
                }))
                .sort((a, b) => new Date(b.date) - new Date(a.date));

            setScannedDocs(pdfFiles);

        } catch (error) {
            console.error('Taranmış belgeler yüklenirken hata:', error);
            setScannedDocs([]);
        } finally {
            setIsLoading(false);
        }
    };

    // Sayfa açıldığında belgeleri yükle
    useEffect(() => {
        loadScannedDocuments();
    }, []);

    // Yeni belge tarama
    const handleScanDocument = async () => {
        try {
            setIsLoading(true);
            const result = await DocumentScanner.scanDocument();

            if (result && result.scannedImages && result.scannedImages.length > 0) {
                // PDF oluştur ve kaydet
                await createPdfFromImages(result.scannedImages);
                // Belgeleri yenile
                await loadScannedDocuments();

                Alert.alert(
                    '✅ Başarılı',
                    'Belge başarıyla tarandı ve kaydedildi!',
                    [{ text: 'Tamam' }]
                );
            }
        } catch (error) {
            console.error('Belge tarama hatası:', error);
            Alert.alert(
                '❌ Hata',
                'Belge tarama sırasında bir hata oluştu.',
                [{ text: 'Tamam' }]
            );
        } finally {
            setIsLoading(false);
        }
    };

    // Dosya seçimi (Upload Screen benzeri)
    const selectPDF = async () => {
        try {
            setIsLoading(true);

            const pickerConfig = {
                type: [types.pdf],
                allowMultiSelection: false,
                mode: 'import',
            };

            if (Platform.OS === 'ios') {
                pickerConfig.copyTo = 'documentDirectory';
            } else if (Platform.OS === 'android') {
                pickerConfig.copyTo = 'cachesDirectory';
            }

            const result = await pick(pickerConfig);

            let selectedFile;
            if (Array.isArray(result) && result.length > 0) {
                selectedFile = result[0];
            } else if (result && typeof result === 'object') {
                selectedFile = result;
            } else {
                throw new Error('Geçersiz dosya seçim sonucu');
            }

            if (selectedFile) {
                // Dosyayı taranmış belgeler klasörüne kopyala
                await copyFileToScanFolder(selectedFile);
                // Belgeleri yenile
                await loadScannedDocuments();

                Alert.alert(
                    '✅ Başarılı',
                    'PDF dosyası başarıyla eklendi!',
                    [{ text: 'Tamam' }]
                );
            }
        } catch (error) {
            console.error('Dosya seçim hatası:', error);
            Alert.alert(
                '❌ Hata',
                'Dosya seçimi sırasında bir hata oluştu.',
                [{ text: 'Tamam' }]
            );
        } finally {
            setIsLoading(false);
        }
    };

    // PDF oluşturma (basitleştirilmiş)
    const createPdfFromImages = async (images) => {
        try {
            // Benzersiz dosya adı oluştur
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const fileName = `taranmis_belge_${timestamp}.pdf`;

            let scanPath;
            if (Platform.OS === 'ios') {
                scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
            } else {
                scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
            }

            // Klasör oluştur
            const exists = await RNFS.exists(scanPath);
            if (!exists) {
                await RNFS.mkdir(scanPath);
            }

            const outputPath = `${scanPath}/${fileName}`;

            // Basit PDF oluşturma - gerçek implementasyon için PDF kütüphanesi gerekli
            // Şimdilik ilk görüntüyü kopyalayalım
            if (images.length > 0) {
                await RNFS.copyFile(images[0], outputPath);
            }

            return outputPath;
        } catch (error) {
            console.error('PDF oluşturma hatası:', error);
            throw error;
        }
    };

    // Dosyayı scan klasörüne kopyala
    const copyFileToScanFolder = async (selectedFile) => {
        try {
            let scanPath;
            if (Platform.OS === 'ios') {
                scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
            } else {
                scanPath = RNFS.DocumentDirectoryPath + '/FirmaCom_Scans';
            }

            // Klasör oluştur
            const exists = await RNFS.exists(scanPath);
            if (!exists) {
                await RNFS.mkdir(scanPath);
            }

            // Benzersiz dosya adı oluştur
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const fileExtension = selectedFile.name.split('.').pop();
            const fileName = `imported_${timestamp}.${fileExtension}`;
            const destPath = `${scanPath}/${fileName}`;

            // Dosyayı kopyala
            let sourceUri = selectedFile.uri;
            if (selectedFile.fileCopyUri) {
                sourceUri = selectedFile.fileCopyUri;
            }

            // URI'den file:// prefix'ini kaldır
            const sourcePath = sourceUri.replace('file://', '');

            await RNFS.copyFile(sourcePath, destPath);

            return destPath;
        } catch (error) {
            console.error('Dosya kopyalama hatası:', error);
            throw error;
        }
    };

    // Dosya boyutunu formatla
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 MB';
        const mb = bytes / (1024 * 1024);
        return `${mb.toFixed(2)} MB`;
    };

    // Belgeyi önizle
    const previewDocument = (doc) => {
        setPreviewDoc(doc);
        setShowPreviewModal(true);
    };

    // Belgeyi sil
    const deleteDocument = async (doc, index) => {
        try {
            Alert.alert(
                '🗑️ Belgeyi Sil',
                `"${doc.name}" dosyasını silmek istediğinizden emin misiniz?`,
                [
                    { text: 'İptal', style: 'cancel' },
                    {
                        text: 'Sil',
                        style: 'destructive',
                        onPress: async () => {
                            try {
                                // Dosyayı fiziksel olarak sil
                                const filePath = doc.uri.replace('file://', '');
                                const exists = await RNFS.exists(filePath);
                                if (exists) {
                                    await RNFS.unlink(filePath);
                                }

                                // State'den kaldır
                                setScannedDocs(prev => prev.filter((_, i) => i !== index));

                                Alert.alert(
                                    '✅ Başarılı',
                                    'Belge başarıyla silindi.',
                                    [{ text: 'Tamam' }]
                                );
                            } catch (error) {
                                console.error('Belge silme hatası:', error);
                                Alert.alert(
                                    '❌ Hata',
                                    'Belge silinirken bir hata oluştu.',
                                    [{ text: 'Tamam' }]
                                );
                            }
                        }
                    }
                ]
            );
        } catch (error) {
            console.error('Silme dialog hatası:', error);
        }
    };

    // Belgeyi belgelerim sayfasına gönder
    const sendToDocuments = (doc) => {
        // UploadScreen modalını aç ve seçilen belgeyi ayarla
        setSelectedDocForUpload({
            fileName: doc.name,
            fileSize: doc.size,
            pdfUri: doc.uri,
            date: doc.date
        });
        setShowUploadModal(true);
    };

    const renderDocumentItem = ({ item, index }) => (
        <View style={styles.documentItem}>
            <TouchableOpacity
                style={styles.documentContent}
                onPress={() => previewDocument(item)}
            >
                <View style={styles.documentIcon}>
                    <Image
                        source={require('../Assets/document.png')}
                        style={styles.iconImage}
                    />
                </View>
                <View style={styles.documentInfo}>
                    <Text style={styles.documentName} numberOfLines={2}>
                        {item.name}
                    </Text>
                    <Text style={styles.documentSize}>
                        {formatFileSize(item.size)}
                    </Text>
                    <Text style={styles.documentDate}>
                        {new Date(item.date).toLocaleDateString('tr-TR')}
                    </Text>
                </View>
            </TouchableOpacity>

            <View style={styles.documentActions}>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => sendToDocuments(item)}
                >
                    <Image
                        source={require('../Assets/send.png')}
                        style={[styles.actionIcon, { tintColor: '#28a745' }]}
                    />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => deleteDocument(item, index)}
                >
                    <Image
                        source={require('../Assets/delete.png')}
                        style={[styles.actionIcon, { tintColor: '#dc3545' }]}
                    />
                </TouchableOpacity>
            </View>
        </View>
    );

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

                <Text style={styles.headerTitle}>Belge Tarama</Text>

                <TouchableOpacity
                    style={styles.refreshButton}
                    onPress={loadScannedDocuments}
                >
                    <Image source={require('../Assets/refresh.png')} style={styles.refreshIcon} />
                </TouchableOpacity>
            </View>

            <View style={styles.content}>
                {/* Hero Section */}
                <View style={styles.heroSection}>
                    <View style={styles.heroIcon}>
                        <Image
                            source={require('../Assets/scan.png')}
                            style={styles.scanIcon}
                        />
                    </View>
                    <Text style={styles.heroTitle}>Belge Tarama Merkezi</Text>
                    <Text style={styles.heroSubtitle}>
                        Belgelerinizi tarayın veya dosyalarınızı içe aktarın
                    </Text>
                </View>

                {/* Action Buttons */}
                <View style={styles.actionButtons}>
                    <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={handleScanDocument}
                        disabled={isLoading}
                    >
                        <Image
                            source={require('../Assets/scan.png')}
                            style={styles.buttonIcon}
                        />
                        <Text style={styles.buttonText}>Belge Tara</Text>
                        <Text style={styles.buttonSubtext}>Kamera ile</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.secondaryButton}
                        onPress={selectPDF}
                        disabled={isLoading}
                    >
                        <Image
                            source={require('../Assets/folder.png')}
                            style={styles.buttonIcon}
                        />
                        <Text style={styles.buttonText}>Dosya Seç</Text>
                        <Text style={styles.buttonSubtext}>Galeri/Klasör</Text>
                    </TouchableOpacity>
                </View>

                {/* Document List */}
                <View style={styles.documentList}>
                    <View style={styles.listHeader}>
                        <Text style={styles.listTitle}>
                            Taranmış Belgeler ({scannedDocs.length})
                        </Text>
                    </View>

                    {isLoading ? (
                        <View style={styles.loadingContainer}>
                            <Text style={styles.loadingText}>Yükleniyor...</Text>
                        </View>
                    ) : scannedDocs.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>Henüz taranmış belge yok</Text>
                            <Text style={styles.emptySubtext}>
                                Yukarıdaki butonları kullanarak belge ekleyin
                            </Text>
                        </View>
                    ) : (
                        <FlatList
                            data={scannedDocs}
                            renderItem={renderDocumentItem}
                            keyExtractor={(item, index) => `${item.uri}-${index}`}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={styles.listContent}
                        />
                    )}
                </View>
            </View>

            {/* Preview Modal */}
            <Modal
                visible={showPreviewModal}
                animationType="slide"
                transparent
                onRequestClose={() => setShowPreviewModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.previewModal}>
                        <View style={styles.previewHeader}>
                            <Text style={styles.previewTitle}>
                                {previewDoc?.name || 'Belge Önizleme'}
                            </Text>
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={() => setShowPreviewModal(false)}
                            >
                                <Text style={styles.closeButtonText}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.previewContent}>
                            <Text style={styles.previewInfo}>
                                Boyut: {previewDoc ? formatFileSize(previewDoc.size) : ''}
                            </Text>
                            <Text style={styles.previewInfo}>
                                Tarih: {previewDoc ? new Date(previewDoc.date).toLocaleDateString('tr-TR') : ''}
                            </Text>
                        </View>

                        <View style={styles.previewActions}>
                            <TouchableOpacity
                                style={styles.previewActionButton}
                                onPress={() => {
                                    setShowPreviewModal(false);
                                    if (previewDoc) {
                                        sendToDocuments(previewDoc);
                                    }
                                }}
                            >
                                <Text style={styles.previewActionText}>Belgelerime Gönder</Text>
                            </TouchableOpacity>
                        </View>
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
    refreshButton: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        width: scale(40),
        height: scale(40),
        borderRadius: moderateScale(20),
        justifyContent: 'center',
        alignItems: 'center',
    },
    refreshIcon: {
        width: scale(20),
        height: scale(20),
        tintColor: '#ffffff',
    },
    content: {
        flex: 1,
        paddingHorizontal: scale(20),
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: verticalScale(30),
    },
    heroIcon: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: 35,
        padding: scale(15),
        marginBottom: verticalScale(15),
    },
    scanIcon: {
        width: scale(50),
        height: scale(50),
        tintColor: '#ffffff',
    },
    heroTitle: {
        fontSize: moderateScale(26),
        fontWeight: '800',
        color: '#ffffff',
        marginBottom: verticalScale(8),
        textAlign: 'center',
    },
    heroSubtitle: {
        fontSize: moderateScale(14),
        color: '#ffffff',
        opacity: 0.8,
        textAlign: 'center',
    },
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: verticalScale(30),
    },
    primaryButton: {
        flex: 0.48,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: moderateScale(18),
        padding: scale(20),
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    secondaryButton: {
        flex: 0.48,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: moderateScale(18),
        padding: scale(20),
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
    },
    buttonIcon: {
        width: scale(32),
        height: scale(32),
        tintColor: '#ffffff',
        marginBottom: verticalScale(8),
    },
    buttonText: {
        fontSize: moderateScale(16),
        fontWeight: '700',
        color: '#ffffff',
        marginBottom: verticalScale(4),
    },
    buttonSubtext: {
        fontSize: moderateScale(12),
        color: '#ffffff',
        opacity: 0.7,
    },
    documentList: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: moderateScale(20),
        padding: scale(15),
    },
    listHeader: {
        marginBottom: verticalScale(15),
    },
    listTitle: {
        fontSize: moderateScale(18),
        fontWeight: '700',
        color: '#ffffff',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        fontSize: moderateScale(16),
        color: '#ffffff',
        opacity: 0.7,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        fontSize: moderateScale(16),
        color: '#ffffff',
        opacity: 0.7,
        marginBottom: verticalScale(8),
    },
    emptySubtext: {
        fontSize: moderateScale(14),
        color: '#ffffff',
        opacity: 0.5,
        textAlign: 'center',
    },
    listContent: {
        paddingBottom: verticalScale(20),
    },
    documentItem: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: moderateScale(12),
        padding: scale(12),
        marginBottom: verticalScale(10),
        alignItems: 'center',
    },
    documentContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    documentIcon: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: moderateScale(10),
        padding: scale(8),
        marginRight: scale(12),
    },
    iconImage: {
        width: scale(24),
        height: scale(24),
        tintColor: '#ffffff',
    },
    documentInfo: {
        flex: 1,
    },
    documentName: {
        fontSize: moderateScale(14),
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: verticalScale(2),
    },
    documentSize: {
        fontSize: moderateScale(12),
        color: '#ffffff',
        opacity: 0.7,
    },
    documentDate: {
        fontSize: moderateScale(12),
        color: '#ffffff',
        opacity: 0.6,
    },
    documentActions: {
        flexDirection: 'row',
    },
    actionButton: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: moderateScale(8),
        padding: scale(8),
        marginLeft: scale(8),
    },
    actionIcon: {
        width: scale(16),
        height: scale(16),
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewModal: {
        backgroundColor: '#ffffff',
        borderRadius: moderateScale(20),
        padding: scale(20),
        width: '90%',
        maxHeight: '80%',
    },
    previewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: verticalScale(20),
    },
    previewTitle: {
        fontSize: moderateScale(18),
        fontWeight: '700',
        color: '#333',
        flex: 1,
    },
    closeButton: {
        backgroundColor: '#f0f0f0',
        borderRadius: moderateScale(15),
        width: scale(30),
        height: scale(30),
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: moderateScale(16),
        color: '#666',
    },
    previewContent: {
        marginBottom: verticalScale(20),
    },
    previewInfo: {
        fontSize: moderateScale(14),
        color: '#666',
        marginBottom: verticalScale(8),
    },
    previewActions: {
        alignItems: 'center',
    },
    previewActionButton: {
        backgroundColor: '#1149D3',
        borderRadius: moderateScale(12),
        paddingVertical: verticalScale(12),
        paddingHorizontal: scale(20),
    },
    previewActionText: {
        fontSize: moderateScale(16),
        fontWeight: '600',
        color: '#ffffff',
    },
});
