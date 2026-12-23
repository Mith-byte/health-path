# Health Path

Hastalıkların Tedavisi ve Önlenmesi Ayı için mobil öncelikli eğitim simülasyonunun temel yapısıdır. Giriş, sunucu veya veritabanı gerektirmez.

## Çalıştırma

Node.js 20.19 veya üzeri ve npm ile aşağıdaki komutları kullanın.

```sh
npm install
npm run dev
```

`npm test` ile yol verilerini ve oyun durumu geçişlerini doğrulayabilirsiniz.

Üretim derlemesinden sonra `npm run test:mobile` ile Chrome üzerinde 360 piksel genişlikte mobil görünümü, dokunmayı, kopyalamayı ve çevrim dışı açılışı sınayabilirsiniz. Chrome kurulu olmalıdır. Gerekirse `CHROME_PATH` ile çalıştırılabilir dosyanın yolunu belirtin.

WhatsApp bağlantı önizlemesinde simgeyi göstermek için `.env.example` dosyasını `.env.local` olarak kopyalayıp `VITE_PUBLIC_URL` değerine uygulamanın tam yayın adresini yazın. Ardından üretim derlemesini yeniden alın.

Örneğin uygulama bir alt dizinde yayımlanıyorsa adresi `https://ornek.org/health-path/` biçiminde, sorgu ve bölüm bilgisi olmadan girin. Bu adres herkese açık paylaşım bilgisine dönüşür. `.env.local` dosyası sürüm denetimine alınmaz. Bu değişkende gizli bilgi kullanmayın.

Üretim çıktısını ve çevrim dışı desteği yerelde incelemek için `npm run build` ve `npm run preview` komutlarını çalıştırın. Hizmet çalışanı üretim sürümünde etkinleşir. Kurulum için HTTPS veya localhost gerekir.

## Yapı

- `src/types/game.ts` oyun verisi ve durum türlerini içerir.
- `src/data/paths.ts` on yolun tanımlarını ve kapı eşlemesini içerir.
- `src/data/infectionScenarios.ts`, `healthScenarios.ts` ve `aidScenarios.ts` toplam 100 karar çiftini içerir.
- `src/engine/shuffle.ts` kapıları Fisher–Yates yöntemiyle karıştırır.
- `src/engine/gameReducer.ts` direnç puanını, seçim geçmişini ve yol durumunu yönetir.
- `src/engine/sound.ts` dış ses dosyası kullanmadan sesleri üretir ve sessiz tercihini saklar.
- `src/components/PathSelector.tsx` gizemli kapıları ve açılma animasyonunu içerir.
- `src/components/PixelMark.tsx` HP piksel simgesini, `EntryLoader.tsx` kısa giriş ekranını içerir.
- `src/components/PixelRunner.tsx` ve `runner.css` ortak koşu ekranını ve karar kontrollerini içerir.
- `src/components/DiseaseEncounter.tsx` ve `SummaryCard.tsx` dalga sonucunu, seçim özetini ve kopyalamayı sunar.
- `src/App.tsx` kapı seçimini, koşuyu, karşılaşmayı ve doğrudan bağlantıları yönetir.
- `public/` uygulama bildirimi, simgeler ve çevrim dışı açılış dosyasını içerir.

Kapılar her girişte ve yeniden karıştırma işleminde rastgele atanır. Bir yola doğrudan erişmek için örneğin `?path=mevsimsel-enfeksiyon` kullanılabilir. Koşuda dokunma, yatay kaydırma ve yön tuşları desteklenir. Kapı puanları ve denge eşiği oyun içi eğitim değerleridir ve klinik ölçüm değildir.

## İçerik dayanakları

- [CDC solunum yolu hastalıklarından korunma](https://www.cdc.gov/respiratory-viruses/prevention/index.html)
- [Dünya Sağlık Örgütü antimikrobiyal direnç](https://www.who.int/health-topics/antimicrobial-resistance)
- [Dünya Sağlık Örgütü hipertansiyon](https://www.who.int/en/news-room/fact-sheets/detail/hypertension)
- [Sağlık Bakanlığı acil sağlık hizmetleri](https://istanbulism.saglik.gov.tr/TR%2C56073/112-acil-saglik-hizmetleri.html)
- [NHS düşük kan şekeri](https://www.nhs.uk/conditions/low-blood-sugar-hypoglycaemia/)
- [NHS astım](https://www.nhs.uk/conditions/asthma/)
- [NHS gıda zehirlenmesi](https://www.nhs.uk/conditions/food-poisoning/)
- [NHS burkulma ve kas yaralanmaları](https://www.nhs.uk/conditions/sprains-and-strains/)
- [NHS yanık ve haşlanma](https://www.nhs.uk/conditions/Burns-and-scalds/)
- [NHS kesik ve sıyrıklar](https://www.nhs.uk/conditions/Cuts-and-grazes/)
- [NHS bayılma](https://www.nhs.uk/symptoms/fainting/)

Yayımdan önce sağlık içeriklerinin yetkin bir sağlık uzmanı tarafından gözden geçirilmesi önerilir.
