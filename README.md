# KatmanLab

KatmanLab, sinir ağlarının veriyi nasıl dönüştürdüğünü tarayıcıda incelemek için hazırlanmış Türkçe bir derin öğrenme laboratuvarıdır. Bir örneği bütün katmanlarda takip edebilir, nöron değerlerini görebilir ve tahminini küçük sayısal deneylerle sınayabilirsin.

## Hızlı başlangıç

Python 3 ile proje klasöründe aşağıdaki komutu çalıştır.

```bash
python serve.py
```

Tarayıcıda [KatmanLab](http://127.0.0.1:8000) adresini aç. Windows'ta Python başlatıcısı için `py serve.py` da kullanılabilir. Sunucuyu durdurmak için Ctrl+C tuşlarına bas.

Eğitilmiş ağırlıklar, veri noktaları, yazı tipleri ve tüm tarayıcı kodu pakete dahildir. Uygulamayı çalıştırmak için ek paket kurmaya, modeli yeniden eğitmeye veya bir API anahtarına ihtiyaç yoktur. ES modülleri ve model dosyaları HTTP üzerinden yüklendiği için yerel sunucuyu kullan.

## Deneyler

| Bölüm | Denenecek soru |
| --- | --- |
| [Aktivasyon laboratuvarı](http://127.0.0.1:8000/#lab) | Üç gizli katmanla iki hilali doğrusal aktivasyon ve ReLU nasıl ayırır? |
| [Doğrusal katmanlar](http://127.0.0.1:8000/#linear) | Matrisler ve bias değerleri birleştirildiğinde örneğin skoru değişir mi? |
| [PCA rehberi](http://127.0.0.1:8000/#pca) | PC1 eksenini ters çevirince hangi özellikler aynı kalır? |
| [Tek nöron](http://127.0.0.1:8000/#noron) | Bias değerini değiştirince ReLU hangi noktada pozitif olur? |
| [Geri yayılım](http://127.0.0.1:8000/#gradyan) | Öğrenme oranı çok büyük olduğunda kayıp neden artabilir? |
| [Evrişim ve havuzlama](http://127.0.0.1:8000/#cnn) | Seçili çıkış hücresine gelen gradyan girdilere nasıl dağılır? |
| [Padding ve maskeleme](http://127.0.0.1:8000/#padding) | Aynı batch içindeki 210 ve 50 token için üst sınır 200 ise kaç PAD gerekir? |

## Model ve görselleştirme

- Dört sentetik veri setinin her birinde 240 etiketli örnek vardır. Veri tohumu 42, ağırlık tohumu 37'dir.
- Her ağ iki girdi, her biri 12 nöronlu 1–5 gizli katman ve tek bir çıkış skoru kullanır. Dört aktivasyonla toplam 80 ağ ayrı ayrı eğitilmiştir.
- Eğitimde tam veri üzerinde Adam ve ikili çapraz entropi kullanılır. Başlangıç ölçekleri ve öğrenme oranları aktivasyona göre değişir. Sonuçlar öğretici örneklerdir. Eğitim doğruluğu, daha önce görülmemiş veride başarıyı ölçmez.
- Her model için 0–200 aralığında beş epoch'ta bir 41 ağırlık kaydı tutulur. Tarayıcı bu kayıtlarla ileri geçişi yeniden hesaplar. Kayıtlar little-endian Float32 biçiminde katman sırasına göre ağırlık ve bias çiftleri içerir.
- Giriş grafiğindeki kesintisiz çizgi ağın sıfır skor sınırıdır. Gizli katmanlardaki kesikli çizgiler her iki boyutlu PCA görünümünde ayrıca eğitilen lojistik regresyonlara aittir.
- PCA tüm örnekler üzerinden her katman için ayrı hesaplanır. Merkezler, yönler, işaretler ve grafik ölçekleri değişebilir. İki katmanın PCA koordinatlarını birbirinden çıkarmak örneğin hareket mesafesini vermez.
- Geri yayılım deneyi tek ağırlıklı bir regresyon kullanır. CNN deneyinde seçilen bir çıkışa birim gradyan verilir. Padding deneyinde maskenin etkisini izole etmek için gerçek token değerleri 2, dolgu değerleri 0 alınır.

## Sayısal kontroller

Tam test seti için Python 3.11–3.14, NumPy ve Node.js 20 veya üzeri kullan. Aşağıdaki komutları tercihen bir sanal ortamda çalıştır.

```bash
python -m pip install -r requirements.txt
python verify.py
```

Testler 3.280 eğitim kaydını tarar. Bunlardan 400 tanesi bağımsız NumPy ileri geçişi ve SVD ile karşılaştırılır. Ek deneylerde sonlu farklarla türevler, evrişim ve havuzlama gradyanları ile 300 farklı batch yapılandırması denetlenir. Tek başına yeni deneyleri sınamak için `node tests/experiments.mjs` yeterlidir.

Ağırlıkları yeniden üretmek istersen `python train.py` komutu `dist/models/` içindeki eğitim dosyalarını günceller. Sonrasında testleri tekrar çalıştır. Sayısal kütüphane ve donanım farklılıkları son basamakları etkileyebilir.

## Proje yapısı

| Dosya | Görev |
| --- | --- |
| `dist/index.html`, `dist/app.mjs` | Uygulama, etkileşimler ve bölümler arası geçiş |
| `dist/math.mjs`, `dist/plots.mjs` | MLP, PCA, sınıflandırıcılar ve Canvas çizimleri |
| `dist/experiments.mjs`, `dist/experiments-math.mjs` | Dört deneyin arayüzü ve sayısal hesapları |
| `dist/style.css`, `dist/experiments.css` | Açık ve koyu tema, farklı ekran boyutları |
| `dist/models/` | Örnekler ve ağırlık kayıtları |
| `tests/`, `verify.py` | Sayısal doğrulama |
| `train.py`, `serve.py` | Model eğitimi ve yerel sunucu |

Inter yazı tipi SIL Open Font License ile dağıtılır. Lisans metni [dist/fonts/OFL.txt](dist/fonts/OFL.txt) dosyasındadır.
