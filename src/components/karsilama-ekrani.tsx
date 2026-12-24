
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ikon } from '@/tasarim/ikon';
import { renk } from '@/tasarim/tema';


export function KarsilamaEkrani() {

  const [gorunsun, setGorunsun] = useState(true);

  // Animasyon değişkenleri
  const saydamlik = useRef(new Animated.Value(1)).current;
  const kuculme = useRef(new Animated.Value(1)).current;
  const kayma = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!gorunsun) return;

    // Yazıyı 3 saniye boyunca göster.
    const zamanlayici = setTimeout(() => {

      // Animasyonları aynı anda başlat.
      Animated.parallel([

        // Ekranın yavaşça saydamlaşması
        Animated.timing(saydamlik, {
          toValue: 0,
          duration: 800,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),

        // Yazının hafifçe küçülmesi
        Animated.timing(kuculme, {
          toValue: 0.9,
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),

        // Yazının yukarı hareket etmesi
        Animated.timing(kayma, {
          toValue: -40,
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),

      ]).start(({ finished }) => {

        if (!finished) return;

        // Modal ekranını tamamen kapat.
        setGorunsun(false);
      });

    }, 3000);

    return () => {
      clearTimeout(zamanlayici);
      saydamlik.stopAnimation();
      kuculme.stopAnimation();
      kayma.stopAnimation();
    };

  }, [gorunsun, saydamlik, kuculme, kayma]);

  // Daha önce gösterilmişse hiçbir şey çizme.
  if (!gorunsun) {
    return null;
  }

  return (
    <Modal
      visible={gorunsun}
      transparent={true}
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={() => {}}
    >

      <StatusBar
        barStyle="light-content"
      />

      <Animated.View
        style={[
          styles.fullScreen,
          { opacity: saydamlik },
        ]}
      >

        <Animated.View
          style={[
            styles.content,
            {
              transform: [
                { scale: kuculme },
                { translateY: kayma },
              ],
            },
          ]}
        >

          <View style={styles.logo}>
            <Ikon ad="yaprak" boyut={44} renk={renk.taze} />
          </View>

          <Text style={styles.heading}>
            Unutma!
          </Text>

          <Text style={styles.message}>
            Çöpe attığın her ürün birilerinin bulamadığıdır.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.appName}>
            İSRAFETME
          </Text>

        </Animated.View>

      </Animated.View>

    </Modal>
  );
}

// Karşılama ekranı tasarımı
const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    backgroundColor: renk.orman,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  content: {
    width: '100%',
    maxWidth: 370,
    alignItems: 'center',
  },
  logo: {
    width: 96,
    height: 96,
    borderTopLeftRadius: 48,
    borderBottomRightRadius: 48,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 14,
    backgroundColor: renk.ormanAcik,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  heading: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: renk.taze,
    textAlign: 'center',
    marginBottom: 14,
  },
  message: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.4,
    color: renk.metinTers,
    textAlign: 'center',
  },
  divider: {
    width: 48,
    height: 3,
    backgroundColor: renk.taze,
    borderRadius: 2,
    marginTop: 36,
    marginBottom: 18,
  },
  appName: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 5,
    color: renk.metinTersIkincil,
  },
});
