// SolveEncryptionPDF utility for MyFiles application
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

const SolveEncryptionPDF = {
    // PDF şifre çözme fonksiyonu
    decryptPDF: async ({
        encryptedFilePath,
        password = 'MyFiles2024'
    }) => {
        try {
            console.log('🔓 PDF şifre çözme işlemi başlatılıyor...');

            // Şifrelenmiş dosyayı oku
            const encryptedData = await RNFS.readFile(encryptedFilePath, 'base64');

            // Basit "şifre çözme" (örnek amaçlı)
            // Gerçek projede güçlü şifre çözme kullanın
            const decryptedData = encryptedData; // Şimdilik doğrudan döndür

            // Geçici dosya oluştur
            const tempPath = Platform.OS === 'ios'
                ? RNFS.TemporaryDirectoryPath
                : RNFS.ExternalCachesDirectoryPath || RNFS.CachesDirectoryPath;

            const timestamp = new Date().getTime();
            const tempFileName = `decrypted_${timestamp}.pdf`;
            const tempFilePath = `${tempPath}/${tempFileName}`;

            // Şifresi çözülmüş veriyi geçici dosyaya yaz
            await RNFS.writeFile(tempFilePath, decryptedData, 'base64');

            console.log('✅ PDF şifresi başarıyla çözüldü');

            return {
                success: true,
                decryptedFilePath: tempFilePath,
                tempFile: tempFilePath
            };

        } catch (error) {
            console.error('❌ PDF şifre çözme hatası:', error);
            throw error;
        }
    },

    // Geçici dosyaları temizleme
    cleanupTempFile: async (filePath) => {
        try {
            if (filePath && await RNFS.exists(filePath)) {
                await RNFS.unlink(filePath);
                console.log('🗑️ Geçici dosya temizlendi:', filePath);
            }
        } catch (error) {
            console.error('⚠️ Geçici dosya temizlenemedi:', error);
        }
    },

    // Şifrelenmiş dosya bilgilerini alma
    getEncryptedFileInfo: async (filePath) => {
        try {
            const exists = await RNFS.exists(filePath);
            if (!exists) {
                throw new Error('Dosya bulunamadı');
            }

            const stat = await RNFS.stat(filePath);
            const fileName = filePath.split('/').pop();

            return {
                name: fileName,
                size: stat.size,
                modificationTime: stat.mtime,
                isEncrypted: fileName.includes('encrypted'),
                path: filePath
            };

        } catch (error) {
            console.error('❌ Dosya bilgileri alınamadı:', error);
            throw error;
        }
    }
};

export default SolveEncryptionPDF;
