# html-video-motoru

HTML/CSS şablonlarından dikey (1080x1920) **mp4** üreten sade video motoru. Headless Chrome sayfayı kare kare "zaman makinesi"
gibi oynatır, ffmpeg birleştirir. Harici servis yok; şablonu bir web sayfası gibi yazarsın.

> English: [README.en.md](README.en.md)

## Nasıl çalışır

1. Senaryo (`senaryolar/*.json`) hangi şablonu ve hangi metinleri kullanacağını söyler.
2. Motor şablonu Chrome'da açar, senaryoyu `window.SENARYO` olarak verir.
3. Her kare için `window.T(t)` çağrılır (t = saniye); sayfa o ana göre kendini çizer. Aynı `t` = aynı kare, rastgelelik yok.
4. Kareler ffmpeg'e akar ve mp4 olur. İstenirse bir müzik dosyası eklenir (giriş/çıkış solması otomatik).

## Kurulum

```bash
npm install
```

Gereksinim: Node.js 18+ ve Chrome/Chromium. Chrome yolunu bulamazsa `CHROME_PATH` ortam değişkeniyle ver
(ör. `CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"`).

## Kullanım

```bash
node motor.js senaryolar/ornek-baslik.json            # cikti/ornek-baslik.mp4 + kapak png
node motor.js senaryolar/ornek-liste.json --kareler   # video yok: 6 önizleme karesi (hızlı kontrol)
```

Motor süreci düşük öncelikle çalıştırır (makineyi kastırmasın); bu yüzden meşgul bir bilgisayarda render yavaş olabilir.
Önce `--kareler` ile bak, sonra tam videoyu üret.

## Şablonlar

| Şablon | Ne için | Senaryo alanları |
|---|---|---|
| `baslik-kartlari` | Büyük başlık + alt metin sahneleri, kayarak geçiş, ilerleme çubuğu | `sahneler[{baslik, alt, sure}]`, `renkler` |
| `liste-karti` | Numaralı kartlarla liste, ilerleme parçaları, kelime kelime altyazı | `baslik`, `giris`, `maddeler[{baslik, alt}]`, `kapanis`, `kartSuresi`, `renkler` |

Başlıkta `*kelime*` yazarsan o kelime vurgu rengiyle çıkar (`baslik-kartlari`).

Ortak senaryo alanları: `sablon`, `ad`, `genislik`, `yukseklik`, `fps`, `muzik` (ses dosyası yolu, senaryo dosyasına göre),
`muzikSes` (0-1).

## Kendi şablonunu yazmak

`sablonlar/<ad>.html` dosyası şunları tanımlamalı:

```js
window.SURE  = 8;            // toplam süre (sn)
window.KAPAK = 1;            // kapak karesinin zamanı (sn)
window.T = function (t) {    // sayfayı t. saniyedeki hale getir (senkron, rastgelelik yok)
  // window.SENARYO'dan oku, stilleri t'ye göre ayarla
};
```

CSS animasyonu/`transition` kullanma; her şeyi `T(t)` içinde `t`'den hesapla, böylece kareler tutarlı olur. Boyutlar için
`vw`/`vh` kullanırsan senaryodan farklı çözünürlük verebilirsin.

## Lisans ve içerik

Kod MIT lisanslıdır. Bu repoda **font, görsel ya da müzik dosyası yoktur**: şablonlar sistem yazı tiplerini kullanır.
Kendi içeriğini eklersen onun lisansından sen sorumlusun. Müzik için telifsiz/açık lisanslı bir dosya kullan.

Telif M250 Development. Bkz. [LICENSE](LICENSE).
