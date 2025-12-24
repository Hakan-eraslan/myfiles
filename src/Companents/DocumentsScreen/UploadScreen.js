import { StyleSheet, Text, View, TouchableOpacity, Modal, Alert, FlatList, TextInput, Platform } from 'react-native'
import React, { useState, useEffect } from 'react'
import LinearGradient from 'react-native-linear-gradient';
import { scale, verticalScale, moderateScale } from '../../utils/Responsive';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function UploadScreen({ onClose, onFileUploaded, selectedDocument }) {
    const [folders, setFolders] = useState([]);
    const [selectedFolder, setSelectedFolder] = useState(null);
    const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');

    // Predefined folders - 4 örnek klasör
    const defaultFolders = [
        { id: 'personal', name: 'Kişisel Belgeler', icon: '👤' },
        { id: 'work', name: 'İş Belgeleri', icon: '💼' },
        { id: 'official', name: 'Resmi Evraklar', icon: '📋' },
        { id: 'finance', name: 'Mali Belgeler', icon: '💰' }
    ];

    useEffect(() => {
        loadFolders();
    }, []);

    // Klasörleri yükle
    const loadFolders = async () => {
        try {
            const storedFolders = await AsyncStorage.getItem('documentFolders');
            if (storedFolders) {
                const parsed = JSON.parse(storedFolders);
                setFolders([...defaultFolders, ...parsed]);
            } else {
                // İlk kullanımda varsayılan klasörleri kaydet
                await AsyncStorage.setItem('documentFolders', JSON.stringify([]));
                setFolders(defaultFolders);
            }
        } catch (error) {
            console.error('Klasörler yüklenirken hata:', error);
            setFolders(defaultFolders);
        }
    };

    // Yeni klasör oluştur
    const createNewFolder = async () => {
        if (!newFolderName.trim()) {
            Alert.alert('Uyarı', 'Klasör adı boş olamaz!');
            return;
        }

        try {
            const newFolder = {
                id: Date.now().toString(),
                name: newFolderName.trim(),
                icon: '📁',
                createdAt: new Date().toISOString()
            };

            // Mevcut özel klasörleri al
            const storedFolders = await AsyncStorage.getItem('documentFolders');
            const customFolders = storedFolders ? JSON.parse(storedFolders) : [];

            // Yeni klasörü ekle
            const updatedCustomFolders = [...customFolders, newFolder];
            await AsyncStorage.setItem('documentFolders', JSON.stringify(updatedCustomFolders));

            // State'i güncelle
            setFolders([...defaultFolders, ...updatedCustomFolders]);
            setNewFolderName('');
            setShowCreateFolderModal(false);

            Alert.alert('✅ Başarılı', 'Yeni klasör oluşturuldu!');
        } catch (error) {
            console.error('Klasör oluşturulurken hata:', error);
            Alert.alert('❌ Hata', 'Klasör oluşturulamadı.');
        }
    };

    // Klasör seç ve belgeyi kaydet
    const selectFolderAndSave = async (folder) => {
        if (!selectedDocument) {
            Alert.alert('Hata', 'Kaydedilecek belge bulunamadı');
            return;
        }

        try {
            // Belgeyi seçilen klasör ile kaydet
            const documentWithFolder = {
                ...selectedDocument,
                folderId: folder.id,
                folderName: folder.name,
                savedAt: new Date().toISOString()
            };

            // Mevcut belgeleri al
            const storedDocs = await AsyncStorage.getItem('savedDocuments');
            const documents = storedDocs ? JSON.parse(storedDocs) : [];

            // Yeni belgeyi ekle
            documents.push(documentWithFolder);
            await AsyncStorage.setItem('savedDocuments', JSON.stringify(documents));

            Alert.alert(
                '✅ Başarılı',
                `Belge "${folder.name}" klasörüne kaydedildi!`,
                [
                    {
                        text: 'Tamam',
                        onPress: () => {
                            if (onFileUploaded) onFileUploaded(documentWithFolder);
                            if (onClose) onClose();
                        }
                    }
                ]
            );
        } catch (error) {
            console.error('Belge kaydedilirken hata:', error);
            Alert.alert('❌ Hata', 'Belge kaydedilemedi.');
        }
    };

    // Klasör öğesi render fonksiyonu
    const renderFolderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.folderItem}
            onPress={() => selectFolderAndSave(item)}
        >
            <View style={styles.folderIcon}>
                <Text style={styles.folderEmoji}>{item.icon}</Text>
            </View>
            <View style={styles.folderInfo}>
                <Text style={styles.folderName}>{item.name}</Text>
                <Text style={styles.folderSubtext}>
                    {item.id === 'personal' || item.id === 'work' || item.id === 'official' || item.id === 'finance'
                        ? 'Varsayılan klasör'
                        : 'Özel klasör'}
                </Text>
            </View>
            <View style={styles.selectButton}>
                <Text style={styles.selectButtonText}>Seç</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <Modal
            visible={true}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <LinearGradient
                        colors={['#1b46b5ff', '#711EA2', '#1149D3']}
                        locations={[0, 0.6, 1]}
                        start={{ x: 0, y: 0.3 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.headerGradient}
                    >
                        <View style={styles.header}>
                            <Text style={styles.headerTitle}>Klasör Seçin</Text>
                            <Text style={styles.headerSubtitle}>
                                Belgenizi kaydetmek için bir klasör seçin
                            </Text>
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={onClose}
                            >
                                <Text style={styles.closeButtonText}>✕</Text>
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>

                    <View style={styles.content}>
                        {/* Belge Bilgisi */}
                        {selectedDocument && (
                            <View style={styles.documentInfo}>
                                <Text style={styles.documentTitle}>Kaydedilecek Belge:</Text>
                                <Text style={styles.documentName}>{selectedDocument.fileName}</Text>
                                <Text style={styles.documentSize}>
                                    {(selectedDocument.fileSize / (1024 * 1024)).toFixed(1)} MB
                                </Text>
                            </View>
                        )}

                        {/* Klasör Listesi */}
                        <View style={styles.folderSection}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>Klasörler</Text>
                                <TouchableOpacity
                                    style={styles.addFolderButton}
                                    onPress={() => setShowCreateFolderModal(true)}
                                >
                                    <Text style={styles.addFolderText}>+ Yeni Klasör</Text>
                                </TouchableOpacity>
                            </View>

                            <FlatList
                                data={folders}
                                renderItem={renderFolderItem}
                                keyExtractor={(item) => item.id}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.folderList}
                            />
                        </View>
                    </View>

                    {/* Yeni Klasör Oluştur Modalı */}
                    <Modal
                        visible={showCreateFolderModal}
                        transparent={true}
                        animationType="fade"
                        onRequestClose={() => setShowCreateFolderModal(false)}
                    >
                        <View style={styles.createModalOverlay}>
                            <View style={styles.createModalContent}>
                                <Text style={styles.createModalTitle}>Yeni Klasör Oluştur</Text>

                                <TextInput
                                    style={styles.folderNameInput}
                                    placeholder="Klasör adını girin..."
                                    placeholderTextColor="#999"
                                    value={newFolderName}
                                    onChangeText={setNewFolderName}
                                    autoFocus
                                />

                                <View style={styles.createModalActions}>
                                    <TouchableOpacity
                                        style={styles.cancelButton}
                                        onPress={() => {
                                            setShowCreateFolderModal(false);
                                            setNewFolderName('');
                                        }}
                                    >
                                        <Text style={styles.cancelButtonText}>İptal</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.createButton}
                                        onPress={createNewFolder}
                                    >
                                        <Text style={styles.createButtonText}>Oluştur</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </Modal>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#ffffff',
        borderTopLeftRadius: moderateScale(20),
        borderTopRightRadius: moderateScale(20),
        maxHeight: '80%',
        overflow: 'hidden',
    },
    headerGradient: {
        paddingTop: Platform.OS === 'ios' ? verticalScale(20) : verticalScale(10),
    },
    header: {
        padding: scale(20),
        position: 'relative',
    },
    headerTitle: {
        fontSize: moderateScale(24),
        fontWeight: '800',
        color: '#ffffff',
        textAlign: 'center',
        marginBottom: verticalScale(8),
    },
    headerSubtitle: {
        fontSize: moderateScale(14),
        color: '#ffffff',
        opacity: 0.9,
        textAlign: 'center',
    },
    closeButton: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? verticalScale(25) : verticalScale(15),
        right: scale(20),
        backgroundColor: 'rgba(255,255,255,0.2)',
        width: scale(35),
        height: scale(35),
        borderRadius: moderateScale(18),
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: moderateScale(18),
        color: '#ffffff',
        fontWeight: 'bold',
    },
    content: {
        padding: scale(20),
        flex: 1,
    },
    documentInfo: {
        backgroundColor: '#f8f9fa',
        borderRadius: moderateScale(12),
        padding: scale(15),
        marginBottom: verticalScale(20),
    },
    documentTitle: {
        fontSize: moderateScale(14),
        fontWeight: '600',
        color: '#666',
        marginBottom: verticalScale(5),
    },
    documentName: {
        fontSize: moderateScale(16),
        fontWeight: '700',
        color: '#333',
        marginBottom: verticalScale(3),
    },
    documentSize: {
        fontSize: moderateScale(12),
        color: '#999',
    },
    folderSection: {
        flex: 1,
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
        color: '#333',
    },
    addFolderButton: {
        backgroundColor: '#1149D3',
        borderRadius: moderateScale(8),
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(6),
    },
    addFolderText: {
        fontSize: moderateScale(12),
        color: '#ffffff',
        fontWeight: '600',
    },
    folderList: {
        paddingBottom: verticalScale(20),
    },
    folderItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: moderateScale(12),
        padding: scale(15),
        marginBottom: verticalScale(10),
        borderWidth: 1,
        borderColor: '#e9ecef',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    folderIcon: {
        backgroundColor: '#f8f9fa',
        borderRadius: moderateScale(10),
        width: scale(45),
        height: scale(45),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scale(15),
    },
    folderEmoji: {
        fontSize: moderateScale(24),
    },
    folderInfo: {
        flex: 1,
    },
    folderName: {
        fontSize: moderateScale(16),
        fontWeight: '600',
        color: '#333',
        marginBottom: verticalScale(2),
    },
    folderSubtext: {
        fontSize: moderateScale(12),
        color: '#999',
    },
    selectButton: {
        backgroundColor: '#28a745',
        borderRadius: moderateScale(8),
        paddingHorizontal: scale(15),
        paddingVertical: verticalScale(8),
    },
    selectButtonText: {
        fontSize: moderateScale(14),
        color: '#ffffff',
        fontWeight: '600',
    },
    createModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    createModalContent: {
        backgroundColor: '#ffffff',
        borderRadius: moderateScale(20),
        padding: scale(20),
        width: '85%',
    },
    createModalTitle: {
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
    createModalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    cancelButton: {
        backgroundColor: '#f0f0f0',
        borderRadius: moderateScale(12),
        paddingVertical: verticalScale(12),
        paddingHorizontal: scale(20),
        flex: 0.45,
    },
    cancelButtonText: {
        fontSize: moderateScale(16),
        color: '#666',
        fontWeight: '600',
        textAlign: 'center',
    },
    createButton: {
        backgroundColor: '#1149D3',
        borderRadius: moderateScale(12),
        paddingVertical: verticalScale(12),
        paddingHorizontal: scale(20),
        flex: 0.45,
    },
    createButtonText: {
        fontSize: moderateScale(16),
        color: '#ffffff',
        fontWeight: '600',
        textAlign: 'center',
    },
});