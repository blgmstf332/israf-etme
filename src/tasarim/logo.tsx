// Uygulama logosu: yapraklı buzdolabı. Açılış ekranıyla aynı görsel; koyu yeşil zemin üzerinde kullanılır.
import { Image } from 'expo-image';

export function Logo({ boyut }: { boyut: number }) {
  return (
    <Image
      source={require('../../assets/images/splash-icon.png')}
      style={{ width: boyut, height: boyut }}
      contentFit="contain"
      accessible={false}
    />
  );
}
