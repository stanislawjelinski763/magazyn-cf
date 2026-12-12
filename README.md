# 🗂️ Magazyn — Prywatna chmura oparta na Cloudflare Pages + Telegram API

Lekki, bezdyskowy menedżer plików i panel komentarzy działający w oparciu o **Cloudflare Pages Functions**, bazę **Cloudflare Workers KV** oraz **Telegram Bot API** jako darmowy magazyn danych.

---

## ✨ Główne funkcje

* **☁️ Bezdyskowa architektura:** Pliki nie zajmują miejsca na serwerze WWW — są przesyłane bezpośrednio do prywatnego kanału na Telegramie, a metadane trafiają do Cloudflare KV.
* **🔐 Zabezpieczony upload:** Wysyłanie plików jest chronione hasłem (`UPLOAD_PASSWORD`) weryfikowanym po stronie funkcji serwerowej.
* **🛡️ Bezpieczne proxy pobierania (`/api/file/[id]`):** Token bota Telegrama (`TELEGRAM_TOKEN`) pozostaje całkowicie ukryty w zmiennych środowiskowych Cloudflare i nigdy nie wycieka do kodu strony.
* **⚡ Kolejka AJAX (Multi-Upload):** Możliwość wybrania przyciskiem lub przeciągnięcia wielu plików do wybranego folderu z podglądem postępu na żywo.
* **⏳ Ochrona przed limitami Telegrama:** Po 10. pliku lub części kolejka robi przerwę 1,5 s, zwiększaną o 0,2 s przy każdej kolejnej wysyłce, maksymalnie do 3,2 s.
* **🖼️ Podgląd multimediów:** Dostępne pliki można otwierać w oknie podglądu; z okna można też przejść do pliku w nowej karcie. Pliki prywatne pozostają dostępne tylko administratorowi.
* **📁 Foldery i filtrowanie plików:** Tworzenie zagnieżdżonych folderów, podgląd lokalizacji, usuwanie folderów z zawartością (z ponownym potwierdzeniem hasła) oraz filtrowanie na *Obrazy*, *Wideo*, *Audio*, *Torrenty* i *Dokumenty*.
* **🔗 Czasowe udostępnianie plików prywatnych:** Administrator może wygenerować link z jednorazowym kodem dostępu, ważny 1, 7, 30 lub 90 dni. Hasło administratora nie jest częścią linku.
* **🧾 Zarządzanie linkami:** Administrator może sprawdzić aktywne linki do prywatnych plików i unieważnić je przed upływem terminu. Kody nie są przechowywane jawnie, więc panel nie wyświetla ponownie pełnych adresów.
* **🔎 Wyszukiwanie i podgląd:** Filtrowanie po nazwie i opisie, sortowanie, podgląd zdjęć w Lightboxie oraz podgląd plików `.txt`, `.json` i `.md`.
* **🗂️ Zarządzanie plikami:** Edycja nazw i opisów, przypinanie do trzech plików, oznaczanie plików jako prywatne oraz kopiowanie linków.
* **📦 Operacje grupowe i archiwizacja:** Administrator może zaznaczyć wiele plików, przenieść je, usunąć lub zmienić ich widoczność (tylko administrator / publiczna), a zawartość bieżącego folderu pobrać jako archiwum ZIP generowane w przeglądarce.
* **📋 Widok i komentarze:** Przełączanie między kafelkami a zwartą listą oraz filtrowanie komentarzy przez kliknięcie kafelka pliku.
* **📈 Postęp udostępnionych pobrań:** Strona udostępniania pokazuje procent i liczbę bajtów pobranych z pliku, również podczas pobierania kolejnych części.
* **📊 Statystyki i komentarze:** Liczniki plików i rozmiarów, odnośniki z komentarzy prowadzące do plików oraz moderacja komentarzy dostępna dla administratora.
* **💬 Panel komentarzy:** Możliwość dodawania wpisów w czasie rzeczywistym wraz z opcjonalnym przypisaniem komentarza do konkretnego pliku.

---

## 🏗️ Struktura projektu

```text
├── index.html                 # Główny widok aplikacji (układ 3-kolumnowy)
├── style.css                  # Ciemny motyw z animowanym tłem i responsywną siatką
├── script.js                  # Obsługa kolejki AJAX, Drag & Drop, komentarzy i filtrów
├── shared.html                # Strona pobierania udostępnionego pliku
├── shared.js                  # Walidacja linku, pobieranie pliku/części i postęp transferu
└── functions/
    └── api/
        ├── data.js            # GET: Pobieranie listy plików, folderów i komentarzy z KV
        ├── folders.js         # POST: Tworzenie folderów chronione hasłem administratora
        ├── delete-folder.js   # POST: Usuwanie folderu i zawartości po potwierdzeniu hasłem
        ├── bulk-files.js      # POST: Grupowe przenoszenie lub usuwanie plików
        ├── create-share.js    # POST: Tworzenie czasowego linku dostępu do pliku prywatnego
        ├── manage-shares.js   # POST: Lista i unieważnianie aktywnych linków udostępniania
        ├── shared-file.js     # GET: Walidacja kodu i pobranie metadanych udostępnionego pliku
        ├── update-file.js     # POST: Edycja metadanych, przypinanie i zmiana prywatności pliku
        ├── delete-comment.js  # POST: Usuwanie komentarza przez administratora
        ├── upload.js          # POST: Weryfikacja hasła + wysyłka pliku do Telegram Bot API
        ├── comment.js         # POST: Zapisywanie komentarzy w bazie KV
        └── file/
            └── [id].js        # GET: Proxy pobierania plików z Telegrama (ukrywa token)
```

---

## 🚀 Jak wdrożyć na Cloudflare Pages?

### 1. Przygotowanie bota Telegrama
1. Utwórz nowego bota u **[@BotFather](https://t.me)** i skopiuj `TELEGRAM_TOKEN`.
2. Utwórz prywatny kanał lub grupę na Telegramie, dodaj bota jako **administratora** (z uprawnieniem do wysyłania wiadomości) i pobierz `TELEGRAM_CHAT_ID` (np. `-100xxxxxxxxxx`).

### 2. Konfiguracja bazy Cloudflare KV
1. W panelu **Cloudflare Dashboard** przejdź do **Storage & Databases → Workers KV**.
2. Utwórz nową przestrzeń nazw (Namespace) o nazwie `MAGAZYN_KV`.

### 3. Wdrożenie z GitHuba
1. Wgraj pliki repozytorium na swoje konto GitHub (zalecane repozytorium **Private**).
2. Wejdź w **Compute (Workers & Pages) → Create → Pages → Connect to Git** i wybierz to repozytorium.
3. Ustawienia budowania:
   * **Build command:** *(pozostaw puste)*
   * **Build output directory:** `/`
4. Po pierwszym wdrożeniu przejdź do **Settings** projektu:
   * **Bindings → Add → KV namespace:** ustaw nazwę zmiennej na `MAGAZYN_KV` i wybierz swoją bazę.
   * **Variables and Secrets → Add (Secret):** dodaj trzy zmienne:
     * `TELEGRAM_TOKEN` — klucz API bota
     * `TELEGRAM_CHAT_ID` — ID kanału/grupy
     * `UPLOAD_PASSWORD` — hasło wymagane do wgrywania plików
5. W zakładce **Deployments** kliknij **Retry deployment**, aby zastosować zmienne środowiskowe.

---

## ⚠️ Uwagi techniczne
* Standardowe **Telegram Bot API** obsługuje pobieranie plików o maksymalnym rozmiarze **20 MB** na pojedynczy plik.
* Zalecane jest utrzymywanie repozytorium jako **prywatnego** ze względu na indywidualną strukturę aplikacji.

---

Część kodu w tym projekcie powstała przy wsparciu narzędzi AI. Cloudflare pages to takie gówno a te darmowe hostingi wszystkie maja zjebanego cURL-a 😭😭😭.
