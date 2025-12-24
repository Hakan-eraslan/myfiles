import { Image, StyleSheet, Text, TouchableOpacity, View, Modal, Dimensions, Alert, Platform, ScrollView } from 'react-native'
import React, { useState, useEffect } from 'react'
import LinearGradient from 'react-native-linear-gradient';
import Pdf from 'react-native-pdf';
import { WebView } from 'react-native-webview';

import { scale, verticalScale, moderateScale } from '../../utils/Responsive';
import { useNavigation } from '@react-navigation/native';
import RNFS from 'react-native-fs';
import UploadScreen from './UploadScreen';
import EncryptionPDF from '../../utils/FunctionApp/EncryptionPDF';

export default function SigininDocumentsScreen({ route }) {
    const { documentId } = route.params;
    const [isFileUploaded, setIsFileUploaded] = useState(false);
    const [uploadedFileName, setUploadedFileName] = useState('');
    const [uploadedFileSize, setUploadedFileSize] = useState(0);
    const [pdfUri, setPdfUri] = useState('');
    // iOS için PDF hata state'i kaldırıldı, sadece WebView kullanılacak
    const [showPdfModal, setShowPdfModal] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [showUploadScreen, setShowUploadScreen] = useState(false);

    // Mock document object - eski data.find yerine
    const filtredDocument = {
        id: documentId,
        name: 'Belge',
        title: 'Belge İşleme',
        description: 'Seçilen belgeyi işleyin'
    };
    const navigation = useNavigation();

    // State değişimlerini izlemek için useEffect
    useEffect(() => {
        console.log('🔄 State Change - showPdfModal:', showPdfModal);
        console.log('🔄 State Change - pdfUri:', pdfUri ? 'Mevcut' : 'Boş');
        console.log('🔄 State Change - isFileUploaded:', isFileUploaded);
    }, [showPdfModal, pdfUri, isFileUploaded]);

    // ScanDocument'dan gelen PDF'yi kontrol et
    useEffect(() => {
        if (route.params?.scannedPdfPath) {
            console.log('📄 Taranan PDF alındı:', route.params.scannedPdfPath);
            setPdfUri(route.params.scannedPdfPath);
            setIsFileUploaded(true);
            setUploadedFileName(route.params.scannedPdfName || 'Taranan Belge');
            setUploadedFileSize(route.params.scannedPdfSize || 0);

            // Route parametrelerini temizle
            navigation.setParams({
                scannedPdfPath: undefined,
                scannedPdfName: undefined,
                scannedPdfSize: undefined
            });
        }
    }, [route.params?.scannedPdfPath]);


    const SavePdflocal = async () => {
        if (!pdfUri || !uploadedFileName) {
            Alert.alert('Hata', 'Gönderilecek PDF dosyası bulunamadı');
            return;
        }

        setIsSending(true);

        try {
            console.log('📄 PDF şifreli olarak kaydediliyor:', {
                pdfUri,
                uploadedFileName,
                documentType: filtredDocument.name
            });

            let base64Data;
            let useRNFS = false;

            // Önce RNFS ile okumayı dene (normal file:// URI'ler için)
            if (pdfUri.startsWith('file://') && !pdfUri.includes('content://')) {
                try {
                    console.log('📖 RNFS ile dosya okunmaya çalışılıyor...');
                    base64Data = await RNFS.readFile(pdfUri, 'base64');
                    console.log('✅ RNFS ile PDF okundu, boyut:', base64Data.length);
                    useRNFS = true;
                } catch (rnfsError) {
                    console.log('⚠️ RNFS hatası, fetch yöntemine geçiliyor:', rnfsError.message);
                    useRNFS = false;
                }
            }

            // RNFS başarısız olursa veya content:// URI ise fetch kullan
            if (!useRNFS) {
                console.log('🌐 Fetch yöntemi kullanılıyor...');

                try {
                    const response = await fetch(pdfUri);
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }

                    const blob = await response.blob();
                    console.log('📦 Blob oluşturuldu, boyut:', blob.size);

                    // Blob'u base64'e çevir
                    const reader = new FileReader();
                    base64Data = await new Promise((resolve, reject) => {
                        reader.onload = () => {
                            const result = reader.result;
                            const base64 = result.split(',')[1]; // data:application/pdf;base64, kısmını çıkar
                            resolve(base64);
                        };
                        reader.onerror = reject;
                        reader.readAsDataURL(blob);
                    });

                    console.log('✅ Fetch ile PDF okundu, boyut:', base64Data.length);

                } catch (fetchError) {
                    console.error('❌ Fetch hatası:', fetchError);
                    throw new Error(`Dosya okunamadı: ${fetchError.message}`);
                }
            }

            // EncryptionPDF modülünü kullanarak şifreleme işlemini yap
            console.log('🔐 EncryptionPDF modülü çağrılıyor...');
            const encryptionResult = await EncryptionPDF.encryptAndSavePDF({
                base64Data,
                uploadedFileName,
                uploadedFileSize,
                filtredDocument
            });

            if (encryptionResult.success) {
                Alert.alert(
                    '✅ Başarılı',
                    `${encryptionResult.message}\n\n📁 Kayıt yeri: ${encryptionResult.details.directory}\n📄 Dosya adı: ${encryptionResult.details.encryptedFileName}\n🔐 Şifreleme: ${encryptionResult.details.encryptionType}`,
                    [
                        {
                            text: 'Tamam',
                            onPress: () => {
                                // Başarılı kayıt sonrası temizlik
                                setIsFileUploaded(false);
                                setUploadedFileName('');
                                setUploadedFileSize(0);
                                setPdfUri('');
                                setShowPdfModal(false);
                            }
                        }
                    ]
                );
            } else {
                throw new Error(encryptionResult.error);
            }

        } catch (error) {
            console.error('❌ PDF kaydetme hatası:', error);
            Alert.alert('Hata', `PDF kaydedilirken hata oluştu:\n${error.message}`);
        } finally {
            setIsSending(false);
        }
    };

    // Dosya boyutunu MB'ye çevir
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 MB';
        const mb = bytes / (1024 * 1024);
        return `${mb.toFixed(2)} MB`;
    };

    const showPdfPreview = () => {
        console.log('=== PDF PREVIEW START ===');
        console.log('Platform:', Platform.OS);
        console.log('DocumentPicker version: ^10.1.5 (Latest)');
        console.log('Current State:');
        console.log('  - isFileUploaded:', isFileUploaded);
        console.log('  - uploadedFileName:', uploadedFileName);
        console.log('  - uploadedFileSize:', uploadedFileSize);
        console.log('  - pdfUri:', pdfUri);
        console.log('  - showPdfModal:', showPdfModal);

        if (!pdfUri) {
            console.log('❌ PDF URI boş!');
            Alert.alert(
                '❌ Hata',
                'PDF dosya yolu bulunamadı.\n\n💡 Çözüm: Dosyayı yeniden seçin.',
                [
                    { text: 'Tamam' },
                    {
                        text: 'Dosya Seç',
                        onPress: () => {
                            console.log('Dosya seçimi yeniden başlatılıyor...');
                            selectPDF();
                        }
                    }
                ]
            );
            return;
        }

        if (pdfUri) {
            console.log('✅ PDF URI mevcut, önizleme hazırlanıyor...');
            console.log('URI detayları:');
            console.log('- Original URI:', pdfUri);
            console.log('- URI Length:', pdfUri.length);
            console.log('- URI Type:', pdfUri.startsWith('content://') ? 'Content URI' : pdfUri.startsWith('file://') ? 'File URI' : 'Other');

            // Android için özel URI kontrolü (yeni API ile daha stabil)
            if (Platform.OS === 'android') {
                console.log('🤖 Android PDF önizleme hazırlanıyor...');

                // Content URI kontrolü (yeni API'de daha az sorun yaşanıyor)
                if (pdfUri.startsWith('content://')) {
                    console.log('⚠️ Android Content URI algılandı');
                    console.log('Yeni API ile content URI\'ler daha stabil çalışmalı...');

                    // Yeni API'de content URI'ler çalışabilir, ancak yine de uyar
                    Alert.alert(
                        '⚠️ Android PDF Önizleme',
                        'Content URI algılandı.\n\n📱 Eğer önizleme çalışmazsa dosyayı yeniden seçin ve "cachesDirectory" kopyasını kullanın.\n\n💡 Yeni API ile daha stabil çalışmalıdır.',
                        [
                            { text: 'Devam Et', onPress: () => setShowPdfModal(true) },
                            {
                                text: 'Yeniden Seç',
                                onPress: () => {
                                    console.log('Android dosya yeniden seçiliyor...');
                                    selectPDF();
                                }
                            }
                        ]
                    );
                    return;
                }

                // File URI formatını kontrol et
                if (!pdfUri.startsWith('file://')) {
                    console.log('🔧 Android için file:// prefix eksik, ekleniyor');
                    // File prefix yoksa ekle (nadiren gerekli)
                }
            }

            console.log('📱 Modal açılıyor - setShowPdfModal(true) çağrılıyor...');

            // State güncellemesini performanslı şekilde yap (yeni API uyumlu)
            // iOS için callback kullanarak güvenilir güncelleme
            // Modal açılırken iOS PDF hata state'i kaldırıldı
            setShowPdfModal(prevState => {
                console.log('setShowPdfModal callback - prevState:', prevState);
                console.log('setShowPdfModal callback - yeni değer: true');
                return true;
            });
            console.log('✅ setShowPdfModal(true) çağrıldı');
            // iOS için ek doğrulama - daha uzun timeout ile state kontrolü
            if (Platform.OS === 'ios') {
                setTimeout(() => {
                    console.log('📱 iOS modal state check - showPdfModal:', showPdfModal);
                    // State henüz güncellenmemişse zorla güncelle
                    setShowPdfModal(currentState => {
                        console.log('iOS timeout check - current state:', currentState);
                        if (!currentState) {
                            console.log('⚠️ iOS modal state güncellemesi gecikmeli, zorla true yapılıyor...');
                            return true;
                        }
                        console.log('✅ iOS modal state zaten true');
                        return currentState;
                    });
                }, 150); // Timeout'u artırdık - iOS'ta state güncellemesi daha uzun sürebiliyor
            }
        }
        console.log('=== PDF PREVIEW END ===');
    };
    const ScanScreenGO = () => {
        navigation.navigate('ScanDocument', {
            documentName: filtredDocument?.namedesc || 'Taranan Belge',
            documentId: documentId
        });
    };
    const CancelButton = () => {
        setIsFileUploaded(false);
        setUploadedFileName('');
        setUploadedFileSize(0);
        setPdfUri('');
        setShowPdfModal(false);
    };

    // Dosya yükleme callback fonksiyonu
    const handleFileUploaded = (fileData) => {
        setIsFileUploaded(true);
        setUploadedFileName(fileData.fileName);
        setUploadedFileSize(fileData.fileSize);
        setPdfUri(fileData.pdfUri);
    };

    // UploadScreen gösterilecekse
    if (showUploadScreen) {
        return (
            <UploadScreen
                documentId={documentId}
                onClose={() => setShowUploadScreen(false)}
                onFileUploaded={handleFileUploaded}
            />
        );
    }

    return (
        <View style={{ flex: 1 }}>
            <LinearGradient
                colors={['#1b46b5ff', '#711EA2', '#1149D3']}
                locations={[0, 0.6, 1]}
                start={{ x: 0, y: 0.3 }}
                end={{ x: 1, y: 1 }}
                style={{ flex: 1 }}
            >
                <View style={styles.container}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <Image source={require('../../Assets/back.png')} style={styles.backButtonIcon} />
                    </TouchableOpacity>
                    <View style={styles.DocumentHeaderContainer}>
                        <Text style={styles.DocumentHeaderTitle}>{filtredDocument.name}</Text>
                        <View style={styles.DocumentsubtitleContainer}>
                            <Image source={require('../../Assets/virgo.png')} style={{ width: scale(24), height: verticalScale(24), tintColor: '#ffffff' }} />
                            <Text style={styles.DocumentHeaderSubtitle}>E imzanızı takınız</Text>
                        </View>

                    </View>
                    <View style={styles.contentsContainer}>
                        <View style={styles.contentsImageContainer}>
                            <Image source={require('../../Assets/save.png')} style={{ width: scale(350), height: verticalScale(350), alignSelf: 'center', marginTop: verticalScale(10) }} />

                        </View>
                        <Text style={styles.contentsText}>
                            {isFileUploaded
                                ? `${filtredDocument.namedesc} başarıyla sisteme yüklendi.`
                                : `${filtredDocument.namedesc} sisteme yüklemek için "Dosya Yükle" butonuna basınız.`
                            }
                        </Text>
                        <View style={styles.uploadContainer}>
                            <TouchableOpacity style={[styles.uploadButton, isFileUploaded && styles.uploadedButton]} onPress={isFileUploaded ? showPdfPreview : () => setShowUploadScreen(true)}>
                                <Image
                                    source={isFileUploaded ? require('../../Assets/check.png') : require('../../Assets/upload.png')}
                                    style={{ width: scale(24), height: verticalScale(24), tintColor: '#ffffff' }}
                                />
                                <Text style={{ color: '#ffffff', marginLeft: scale(10) }}>
                                    {isFileUploaded ? 'Belge Yüklendi' : 'Dosya Yükle'}
                                </Text>
                            </TouchableOpacity>

                            {/* Dosya bilgileri ve çarpı butonu yanında */}
                            {isFileUploaded ? (
                                <View style={styles.fileInfoContainer}>
                                    <View style={styles.fileInfoWrapper}>
                                        <Text style={styles.fileName} numberOfLines={1}>
                                            {uploadedFileName}
                                        </Text>
                                        <Text style={styles.fileSize}>
                                            {formatFileSize(uploadedFileSize)}
                                        </Text>
                                    </View>
                                    <TouchableOpacity onPress={CancelButton} style={styles.fileCloseButton}>
                                        <Text style={styles.fileCloseText}>✕</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <TouchableOpacity style={[styles.uploadButton, { backgroundColor: '#28a745', }]} onPress={ScanScreenGO} >
                                    <Image
                                        source={require('../../Assets/scan.png')}
                                        style={{ width: scale(24), height: verticalScale(24), tintColor: '#ffffff' }}
                                    />
                                    <Text style={{ color: '#ffffff', marginLeft: scale(10) }}>
                                        Belgeyi Tara
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                    <View style={styles.DownloadContainer}>
                        <View style={styles.DownloadgeneralContainer}>
                            <TouchableOpacity
                                style={[
                                    styles.DownuploadButton,
                                    (!isFileUploaded || isSending) && styles.disabledButton
                                ]}
                                onPress={SavePdflocal}
                                disabled={!isFileUploaded || isSending}
                            >
                                <Text style={{ color: '#ffffff', marginRight: scale(10) }}>
                                    {isSending ? 'Kaydediliyor...' : 'Dosyayı Kaydet'}
                                </Text>
                                <Image source={require('../../Assets/send.png')} style={{ width: scale(24), height: verticalScale(24), tintColor: '#ffffff' }} />
                            </TouchableOpacity>

                        </View>

                    </View>
                </View>

            </LinearGradient>

            {/* PDF Modal */}
            {console.log('Modal render - showPdfModal:', showPdfModal)}
            {console.log('Modal render - pdfUri:', pdfUri ? 'Mevcut' : 'Boş')}
            <Modal
                visible={showPdfModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => {
                    console.log('Modal onRequestClose çağrıldı');
                    setShowPdfModal(false);
                }}
                onShow={() => {
                    console.log('✅ Modal başarıyla gösterildi - onShow event');
                }}
                onDismiss={() => {
                    console.log('Modal kapatıldı - onDismiss event');
                }}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>PDF Önizleme</Text>
                            <TouchableOpacity
                                onPress={() => {
                                    console.log('X butonu basıldı');
                                    setShowPdfModal(false);
                                }}
                                style={styles.modalCloseButton}
                            >
                                <Text style={styles.modalCloseText}>✕</Text>
                            </TouchableOpacity>
                        </View>
                        {console.log('Modal içinde - pdfUri:', pdfUri)}

                        {/* Platform-specific PDF rendering */}
                        {pdfUri ? (
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: '#000', fontSize: 16, textAlign: 'center', marginVertical: 10, paddingHorizontal: 15 }}>
                                    {uploadedFileName}
                                </Text>

                                {Platform.OS === 'ios' ? (
                                    /* iOS için ScrollView içinde WebView */
                                    <ScrollView
                                        style={{ flex: 1 }}
                                        showsVerticalScrollIndicator={true}
                                        bounces={true}
                                    >
                                        <View style={{ flex: 1, minHeight: Dimensions.get('window').height * 0.6 }}>
                                            <WebView
                                                source={{ uri: pdfUri }}
                                                style={{ width: '100%', height: Dimensions.get('window').height * 0.6, backgroundColor: '#fff' }}
                                                originWhitelist={["*"]}
                                                useWebKit={true}
                                                startInLoadingState={true}
                                                javaScriptEnabled={true}
                                                domStorageEnabled={true}
                                                allowFileAccess={true}
                                                allowUniversalAccessFromFileURLs={true}
                                                onError={e => {
                                                    console.log('WebView PDF yükleme hatası:', e.nativeEvent);
                                                    Alert.alert('WebView PDF Hatası', 'WebView ile PDF de açılamadı.');
                                                }}
                                            />
                                        </View>
                                    </ScrollView>
                                ) : (
                                    /* Android için doğrudan PDF - ScrollView yok */
                                    <View style={{ flex: 1 }}>
                                        {console.log('🤖 Android PDF Component rendering...')}
                                        {console.log('🤖 Android PDF URI:', pdfUri)}
                                        <Pdf
                                            source={{
                                                uri: pdfUri,
                                                cache: true,
                                                headers: {},
                                            }}
                                            style={{
                                                flex: 1,
                                                width: '100%',
                                                height: '100%',
                                                backgroundColor: '#ffffff',
                                            }}
                                            onLoadProgress={(percent) => {
                                                console.log(`🤖 Android PDF yükleme: %${(percent * 100).toFixed(0)}`);
                                            }}
                                            onLoadComplete={(numberOfPages, filePath) => {
                                                console.log(`✅ Android PDF başarıyla yüklendi: ${numberOfPages} sayfa`);
                                                console.log(`✅ Android PDF dosya yolu: ${filePath}`);
                                            }}
                                            onPageChanged={(page, numberOfPages) => {
                                                console.log(`Android Sayfa: ${page}/${numberOfPages}`);
                                            }}
                                            onError={(error) => {
                                                console.log('❌ Android PDF yükleme hatası:', error);
                                                console.log('❌ PDF URI kontrol:', pdfUri);
                                                console.log('❌ URI Type:', pdfUri.startsWith('content://') ? 'Content URI' : pdfUri.startsWith('file://') ? 'File URI' : 'Other');

                                                Alert.alert(
                                                    'PDF Yükleme Hatası',
                                                    `Android'de PDF yüklenemedi.\n\n🔍 Hata detayları:\n${error.message || 'Bilinmeyen hata'}\n\n💡 Çözüm önerileri:\n• Dosyayı yeniden seçin\n• Farklı bir PDF dosyası deneyin\n• Uygulama izinlerini kontrol edin`,
                                                    [
                                                        { text: 'Tamam', style: 'cancel' },
                                                        {
                                                            text: 'Yeniden Seç',
                                                            onPress: () => {
                                                                setShowPdfModal(false);
                                                                setTimeout(() => selectPDF(), 500);
                                                            }
                                                        }
                                                    ]
                                                );
                                            }}
                                            spacing={0}
                                            enablePaging={true}
                                            horizontal={false}
                                            fitPolicy={0}
                                            minScale={0.5}
                                            maxScale={3.0}
                                            scale={1.0}
                                            enableDoubleTapZoom={true}
                                            enableAntialiasing={true}
                                            enableAnnotationRendering={false}
                                            password=""
                                            showsHorizontalScrollIndicator={false}
                                            showsVerticalScrollIndicator={true}
                                        />
                                    </View>
                                )}
                            </View>
                        ) : (
                            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                                <Text style={{ color: '#000', fontSize: 16 }}>PDF URI bulunamadı</Text>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>

        </View>
    );
}

const styles = StyleSheet.create({
    container:
    {
        flex: 1,

    },
    DocumentHeaderContainer:
    {
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: Platform.OS === 'ios' ? verticalScale(100) : verticalScale(80),

    },
    DocumentHeaderTitle:
    {
        fontSize: moderateScale(26),
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: verticalScale(10),
    },
    DocumentsubtitleContainer:
    {
        flexDirection: 'row',
        alignItems: 'center',

        marginBottom: verticalScale(20),
    },
    DocumentHeaderSubtitle:
    {
        fontSize: moderateScale(13),
        color: '#fff',
        marginLeft: scale(10),
        fontWeight: '500',

    },
    contentsContainer:
    {

        width: '90%',
        height: verticalScale(450),
        marginHorizontal: scale(20),
        borderRadius: moderateScale(10),
    },
    contentsText:
    {
        fontSize: moderateScale(14),
        color: '#ffffff',
        marginHorizontal: scale(15),
        marginTop: verticalScale(10),

    },
    uploadContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: verticalScale(30),
        marginHorizontal: scale(15),
        flexWrap: 'wrap',
    },
    uploadButton:
    {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        backgroundColor: '#396be8ff',
        paddingVertical: verticalScale(13),
        paddingHorizontal: scale(15),
        borderRadius: moderateScale(10),
        minWidth: scale(140),
        marginRight: scale(10),
    },
    uploadedButton:
    {
        backgroundColor: '#28a745', // Yeşil renk
    },
    backButton: {
        position: 'absolute',
        left: scale(15),
        backgroundColor: 'rgba(255,255,255,0.2)',
        width: scale(40),
        height: scale(40),
        borderRadius: moderateScale(20),
        justifyContent: 'center',
        alignItems: 'center',
        top: Platform.OS === 'ios' ? verticalScale(55) : verticalScale(36),
    },
    backButtonIcon: {
        width: scale(20),
        height: scale(20),

    },
    backButtonText: {
        color: '#1149D3',
        fontWeight: 'bold',
        fontSize: moderateScale(16),
    },
    fileInfoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: moderateScale(8),
        paddingVertical: Platform.OS === 'ios' ? verticalScale(10) : verticalScale(7),
        paddingHorizontal: scale(7),

        flex: 1,
        minWidth: scale(140),
    },
    fileInfoWrapper: {
        flex: 1,

    },
    fileName: {
        color: '#ffffff',
        fontSize: moderateScale(14),
        fontWeight: '600',
        marginBottom: verticalScale(2),
        flexShrink: 1,
    },
    fileSize: {
        color: '#ffffff',
        fontSize: moderateScale(12),
        opacity: 0.8,
    },
    fileCloseButton: {
        backgroundColor: '#ff4444',
        borderRadius: moderateScale(12),
        width: scale(24),
        height: verticalScale(24),
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: scale(10),
    },
    fileCloseText: {
        color: '#ffffff',
        fontSize: moderateScale(12),
        fontWeight: 'bold',
    },
    ScanContainer:
    {
        borderWidth: 1,
        borderColor: '#ffffff',
        borderRadius: moderateScale(10),
        padding: scale(15),
        backgroundColor: '#396be8ff',
    },
    DownloadContainer:
    {
        flex: 1,
        marginTop: verticalScale(80),

        width: '100%',
        height: verticalScale(120),

        backgroundColor: '#000000',
    },
    DownloadgeneralContainer:
    {

        marginHorizontal: scale(10),
    },
    DownuploadButton:
    {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#396be8ff',
        height: verticalScale(50),
        borderRadius: moderateScale(10),
        marginTop: verticalScale(20),

        paddingHorizontal: scale(20),
    },
    DownrightuploadButton:
    {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#ffffff',
        height: verticalScale(50),
        borderRadius: moderateScale(10),
        marginTop: verticalScale(20),
        marginRight: scale(20),
        paddingHorizontal: scale(20),
    },
    disabledButton: {
        backgroundColor: '#666666',
        opacity: 0.6,
    },
    modalContainer: {


        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: scale(26),
        paddingVertical: verticalScale(20),
        marginTop: Platform.OS === 'ios' ? verticalScale(95) : verticalScale(100),
        height: Platform.OS === 'ios' ? verticalScale(530) : verticalScale(530), // Ekran yüksekliğine göre ayarlandı
    },
    modalContent: {
        backgroundColor: '#ffffff',
        borderRadius: moderateScale(15),
        width: '95%',
        height: '85%',
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 5,
        },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 15,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: scale(15),
        backgroundColor: '#396be8ff',
        borderTopLeftRadius: moderateScale(10),
        borderTopRightRadius: moderateScale(10),
    },
    modalTitle: {
        color: '#ffffff',
        fontSize: moderateScale(18),
        fontWeight: 'bold',
    },
    modalCloseButton: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: moderateScale(15),
        width: scale(30),
        height: verticalScale(30),
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalCloseText: {
        color: '#ffffff',
        fontSize: moderateScale(18),
        fontWeight: 'bold',
    },
    pdfViewer: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
})