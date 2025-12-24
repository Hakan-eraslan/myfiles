// src/utils/responsive2.js
import { Dimensions, PixelRatio, Platform } from 'react-native';

// Alternatif referans (Android dünyasında daha yaygın): 360x800
const BASE = { width: 360, height: 800 };

// Her çağrıda güncel ölçüler alınır (orientation değişimlerinde ekstra listener gerekmez)
const getScreen = () => Dimensions.get('window');

// Yatay ölçek
const hScale = (size) => {
  const { width } = getScreen();
  const scaled = (width / BASE.width) * size;
  return Platform.select({
    ios: Math.round(scaled),
    android: Math.round(PixelRatio.roundToNearestPixel(scaled)),
    default: Math.round(scaled),
  });
};

// Dikey ölçek
const vScale = (size) => {
  const { height } = getScreen();
  const scaled = (height / BASE.height) * size;
  return Platform.select({
    ios: Math.round(scaled),
    android: Math.round(PixelRatio.roundToNearestPixel(scaled)),
    default: Math.round(scaled),
  });
};

// Orta ölçek (tasarımı fazla bozmayacak yumuşak ölçekleme)
const mScale = (size, factor = 0.5) => {
  return size + (hScale(size) - size) * factor;
};

// Genişliğin yüzdesi (ör: wp(50) => ekran genişliğinin %50'si)
const wp = (percentage) => {
  const { width } = getScreen();
  return Math.round((percentage / 100) * width);
};

// Yüksekliğin yüzdesi (ör: hp(30) => ekran yüksekliğinin %30'u)
const hp = (percentage) => {
  const { height } = getScreen();
  return Math.round((percentage / 100) * height);
};

// Font boyutu normalize (erişilebilirlik fontScale'ini hesaba katar, aşırı büyümeyi kırpar)
const normalizeFont = (size, factor = 0.3) => {
  // Temelde mScale ile hafif ölçekle, sonra font ölçeğine göre düzelt
  const base = mScale(size, factor);
  const fontScale = PixelRatio.getFontScale();
  const scaled = base / fontScale; // erişilebilirlik ile aşırı büyümeyi törpüler
  return Platform.OS === 'ios'
    ? Math.round(scaled)
    : Math.round(PixelRatio.roundToNearestPixel(scaled));
};

// Basit tablet tespiti: min boyut >= 600dp ise tablet say
const isTablet = () => {
  const { width, height } = getScreen();
  const minDim = Math.min(width, height);
  return minDim >= 600;
};

// Basit breakpoint yardımcıları
const breakpoints = {
  phone: 0,
  smallPhone: 320,
  tablet: 600,
  largeTablet: 900,
};

const currentBreakpoint = () => {
  const { width } = getScreen();
  if (width >= breakpoints.largeTablet) return 'largeTablet';
  if (width >= breakpoints.tablet) return 'tablet';
  if (width >= breakpoints.smallPhone) return 'smallPhone';
  return 'phone';
};

export {
  hScale as scale,
  vScale as verticalScale,
  mScale as moderateScale,
  wp,
  hp,
  normalizeFont,
  isTablet,
  currentBreakpoint,
  breakpoints,
};
