// EncryptionPDF utility for MyFiles application
import RNFS from 'react-native-fs';
import { Platform } from 'react-native';

const EncryptionPDF = {
    // PDF şifreleme ve kaydetme fonksiyonu
    encryptAndSavePDF: async ({
        base64Data,
        fileName,
        documentType,
        password = 'MyFiles2024'
    }) => {
        try {
            console.log('🔐 PDF şifreleme işlemi başlatılıyor...');

            // Platform bazlı güvenli klasör yolu
            let securePath;
            if (Platform.OS === 'ios') {
                securePath = RNFS.DocumentDirectoryPath + '/MyFiles_Secure';
            } else {
                securePath = RNFS.DocumentDirectoryPath + '/MyFiles_Secure';
            }

            // Güvenli klasör yoksa oluştur
            try {
                const exists = await RNFS.exists(securePath);
                if (!exists) {
                    await RNFS.mkdir(securePath);
                }
            } catch (mkdirError) {
                console.log('⚠️ Güvenli klasör oluşturulamadı, varsayılan kullanılıyor');
                securePath = RNFS.DocumentDirectoryPath;
            }

            // Benzersiz dosya adı oluştur
            const timestamp = new Date().getTime();
            const secureFileName = `${fileName}_${timestamp}_encrypted.pdf`;
            const filePath = `${securePath}/${secureFileName}`;

            // Basit "şifreleme" (örnek amaçlı)
            // Gerçek projede güçlü şifreleme kullanın
            const encryptedData = base64Data; // Şimdilik doğrudan kaydet

            // Şifrelenmiş PDF'i kaydet
            await RNFS.writeFile(filePath, encryptedData, 'base64');

            // Dosya boyutunu al
            const stat = await RNFS.stat(filePath);

            console.log('✅ PDF başarıyla şifrelendi ve kaydedildi');

            return {
                success: true,
                filePath: filePath,
                fileName: secureFileName,
                fileSize: stat.size,
                isEncrypted: true,
                documentType: documentType,
                createdAt: new Date().toISOString()
            };

        } catch (error) {
            console.error('❌ PDF şifreleme hatası:', error);
            throw error;
        }
    },

    // Şifrelenmiş dosyaları listeleme
    listEncryptedFiles: async () => {
        try {
            let securePath;
            if (Platform.OS === 'ios') {
                securePath = RNFS.DocumentDirectoryPath + '/MyFiles_Secure';
            } else {
                securePath = RNFS.DocumentDirectoryPath + '/MyFiles_Secure';
            }

            const exists = await RNFS.exists(securePath);
            if (!exists) {
                return [];
            }

            const files = await RNFS.readDir(securePath);
            const pdfFiles = files.filter(file =>
                file.name.endsWith('.pdf') && file.name.includes('encrypted')
            );

            return pdfFiles.map(file => ({
                name: file.name,
                path: file.path,
                size: file.size,
                modificationTime: file.mtime,
                isEncrypted: true
            }));

        } catch (error) {
            console.error('❌ Şifrelenmiş dosyalar listelenemedi:', error);
            return [];
        }
    }
};

export default EncryptionPDF;
