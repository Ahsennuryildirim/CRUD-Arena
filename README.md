# CRUD Arena v2 — Gerçek Prisma + PostgreSQL

Bu sürüm Prisma Client ile PostgreSQL'e gerçek sorgular gönderir. Öğrenci kodu kontrollü metin doğrulamasından geçirilir; doğrulanan görev için sunucuda ilgili Prisma işlemi çalışır. **Bu prototip öğrenci kodunu doğrudan çalıştırmaz** (güvenlik amacıyla), yazdığı sorgu kalıbını doğrular ve sunucuda eşdeğer Prisma işlemini çalıştırır.

## 1) Gerekenler
- Node.js 18+ (önerilen 20+)
- PostgreSQL erişimi: yerel PostgreSQL veya Supabase/Neon gibi bir sağlayıcı

## 2) Veritabanı bağlantısını tanımla
1. `.env.example` dosyasının kopyasını `.env` olarak oluştur.
2. `.env` içindeki `DATABASE_URL` alanına PostgreSQL bağlantı adresini yaz.
3. `ADMIN_PIN` değerini kendi öğretmen PIN'inle değiştir.

Örnek biçim (gerçek kullanıcı/parola değil):
`postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public`

## 3) Kurulum ve çalıştırma
Terminali bu klasörde aç:

```bash
npm install
npx prisma generate
npx prisma db push
npm start
```

Tarayıcı: http://localhost:3000

İlk açılışta Personel tablosu boşsa başlangıç kaydı otomatik eklenir (ID 1: Ayşe Demir / İnsan Kaynakları).

## 4) Kullanım
- Öğrenci adını yazar ve giriş yapar.
- Öğretmen PIN'i girip 1-5 aşamalardan birini açar. Öğrenci ekranları 2.5 saniyede bir ortak aşamayı yeniler.
- Öğrenci görev metnini okur, kod alanını düzenler ve Sorguyu çalıştır'a basar.
- Kod koşulları kontrol edilir; doğruysa gerçek Prisma/PostgreSQL işlemi yapılır, tabloda sonuç gösterilir.

## Görevler
1. `findMany()` ile listele.
2. `create()` ile Deniz Kaya / Bilgi İşlem kaydı ekle.
3. ID 1 kaydının departmanını Ar-Ge yap (`update`).
4. ID 1 kaydını sil (`delete`).
5. `findMany()` ile kalıcılığı tekrar okuyarak kanıtla.

## Öğretmen paneli
PIN varsayılanı `.env.example` içindeki 2468'dir. Kurulumda değiştirilmesi önerilir. Aşamalar, aynı sunucuya bağlanan tarayıcılarda ortaklaşır. Reset düğmesi yalnızca sınıf puan/katılım durumunu sıfırlar; PostgreSQL kayıtlarını silmez.

## Güvenlik / sınıf kullanım notu
Bu, sınıf içi demo/prototipidir. Öğretmen panelinde basit PIN kontrolü vardır, fakat internet üzerinde herkese açık kullanıma uygun güvenlik, kimlik doğrulama, rate-limit, güvenli kod sandbox'ı ve TLS yapılandırması içermez. Sınıf cihazlarının ortak erişebileceği bir sunucuda/hostingde çalıştırmadan önce ek güvenlik önlemleri gerekir. Öğrenci kodu eval ile çalıştırılmaz.
