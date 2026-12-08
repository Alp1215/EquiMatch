# EquiMatch

Öğrencilerin geçmiş ders denkliklerini arayabildiği, yapay zeka destekli benzer OSTİM dersi önerisi alabildiği ve koordinatör onayına başvuru gönderebildiği web platformu.

## Klasör Yapısı
- `/backend` – API, kimlik doğrulama, roller ve veritabanı işlemleri
- `/frontend` – Öğrenci ve koordinatör arayüzleri
- `/ai` – Ders benzerliği ve öneri modeli

## Kurulum (Lokal Geliştirme)
1. Repoyu klonlayın:
   git clone https://github.com/Alp1215/EquiMatch.git
   cd EquiMatch
   git checkout dev
2. `.env.example` dosyasını kopyalayıp adını `.env` yapın ve kendi yerel değerlerinizi girin.
3. Çalıştığınız klasörün (`backend`, `frontend`, `ai`) bağımlılıklarını kurun.

## Branch & Commit Kuralları
- `main`: Sadece çalışan, onaylanmış sürüm (doğrudan push kapalıdır, PR zorunludur).
- `dev`: Günlük geliştirme ve birleştirme dalı.
- Commit mesajlarının başına Jira bilet kodunu ekleyin (Örn: `EDU-11: login endpoint eklendi`).