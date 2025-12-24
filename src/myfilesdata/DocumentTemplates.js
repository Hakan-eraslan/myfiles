// YOL: MyFiles/src/myfilesdata/DocumentTemplates.js

// Bu dosya, uygulamanızın hangi belge türlerini istediğini tanımlar.
// SigininDocumentsScreen bu dosyayı okuyarak ne istediğini bilir.

const documentTemplates = [
  {
    id: 1, // Bu ID, belge TÜRÜNÜ (template) tanımlar
    name: 'Kimlik Fotokopisi',
    namedesc: 'Kimliğinizin ön ve arka yüzünü',
    // GÖRSEL YOLU: Bu yolu kendi projenizdeki asset yapınıza göre güncelleyin
    image: require('../assets/images/id-card.png') 
  },
  {
    id: 2,
    name: 'İkametgah Belgesi',
    namedesc: 'E-Devlet\'ten alınan ikametgah belgenizi',
    image: require('../assets/images/document.png')
  },
  {
    id: 8, // Sizin 'Ticaret Sicil Tasdiknamesi' örneğiniz
    name: 'Ticaret Sicil Tasdiknamesi',
    namedesc: 'Ticaret Sicil Tasdiknamesini',
    image: require('../assets/images/newspapercertificate.png')
  },
  // ...İstediğiniz diğer belge şablonları
];

export default documentTemplates;