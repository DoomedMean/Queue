# Backend API Contract — Queue System

> Dokumen ini dihasilkan dari analisis kode frontend dan berfungsi sebagai pedoman lengkap untuk implementasi backend.

---

## 1. Konfigurasi Dasar

| Item            | Nilai Default                    | Keterangan                                       |
| --------------- | -------------------------------- | ------------------------------------------------ |
| SignalR Hub URL | `http://localhost:5000/queueHub` | Dapat di-override via env `VITE_SIGNALR_HUB_URL` |
| Transport       | WebSockets                       | `skipNegotiation: false`                         |
| Protocol        | JSON (default SignalR)           |                                                  |

Frontend melakukan **auto-reconnect** dengan interval: `0ms → 2000ms → 5000ms → 10000ms → 30000ms`.

---

## 2. SignalR Hub

Hub harus didaftarkan di path: **`/queueHub`**

### 2.1 Event: Server → Semua Client

Event berikut dikirim dari server ke semua client yang terhubung (broadcast).

---

#### `QueueCalled`

Dikirim ketika sebuah nomor antrian dipanggil ke loket.

> Frontend juga mendengarkan alias **`ReceiveQueueCalled`** — cukup implementasikan salah satu, direkomendasikan `QueueCalled`.

**Payload:**

```json
{
  "queueNumber": "A012",
  "counterName": "Teller 1",
  "serviceName": "Teller"
}
```

| Field         | Tipe     | Keterangan                                                |
| ------------- | -------- | --------------------------------------------------------- |
| `queueNumber` | `string` | Nomor antrian, format: `[prefix][3 digit]`, contoh `A012` |
| `counterName` | `string` | Nama loket yang memanggil                                 |
| `serviceName` | `string` | Nama layanan                                              |

**Efek di frontend:**

- Memperbarui `lastCalledNumber`, `lastCalledCounter`, `lastCalledService`
- Memindahkan item dari `waitingList` ke `servingList`
- Memicu pengumuman suara (TTS)

---

#### `QueueUpdate`

Dikirim untuk menyinkronkan seluruh state antrian. Kirim setelah setiap perubahan data.

> Frontend juga mendengarkan alias **`ReceiveQueueUpdate`**.

**Payload:**

```json
{
  "servingList": [
    {
      "queueNumber": "A012",
      "counterName": "Teller 1",
      "serviceName": "Teller",
      "calledAt": "2026-04-23T08:30:00.000Z"
    }
  ],
  "waitingList": [
    {
      "queueNumber": "A013",
      "serviceName": "Teller",
      "registeredAt": "2026-04-23T08:25:00.000Z"
    }
  ]
}
```

| Field         | Tipe                 | Keterangan                        |
| ------------- | -------------------- | --------------------------------- |
| `servingList` | `QueueServingItem[]` | Daftar nomor yang sedang dilayani |
| `waitingList` | `QueueWaitingItem[]` | Daftar nomor yang sedang menunggu |

**QueueServingItem:**

| Field         | Tipe     | Keterangan                         |
| ------------- | -------- | ---------------------------------- |
| `queueNumber` | `string` | Nomor antrian                      |
| `counterName` | `string` | Nama loket                         |
| `serviceName` | `string` | Nama layanan                       |
| `calledAt`    | `string` | ISO 8601 datetime, kapan dipanggil |

**QueueWaitingItem:**

| Field          | Tipe     | Keterangan                           |
| -------------- | -------- | ------------------------------------ |
| `queueNumber`  | `string` | Nomor antrian                        |
| `serviceName`  | `string` | Nama layanan                         |
| `registeredAt` | `string` | ISO 8601 datetime, kapan didaftarkan |

---

#### `Announcement`

Dikirim untuk menampilkan teks berjalan (ticker) di layar display.

**Payload:** `string` (plain text)

```
"Selamat datang di layanan kami. Harap persiapkan dokumen Anda."
```

---

### 2.2 Method: Client → Server (Hub Invocations)

Method berikut dipanggil oleh client admin menggunakan `connection.invoke(...)`.

---

#### `CallNext`

Memanggil nomor antrian berikutnya yang menunggu untuk layanan tertentu ke loket tertentu.

```
invoke("CallNext", counterName: string, serviceName: string)
```

| Parameter     | Tipe     | Contoh       |
| ------------- | -------- | ------------ |
| `counterName` | `string` | `"Teller 1"` |
| `serviceName` | `string` | `"Teller"`   |

**Logika yang diharapkan backend:**

1. Ambil nomor pertama dari `waitingList` yang memiliki `serviceName` cocok
2. Pindahkan ke `servingList` dengan `calledAt = now()`
3. Broadcast `QueueCalled` ke semua client
4. Broadcast `QueueUpdate` ke semua client

---

#### `CallSpecific`

Memanggil nomor antrian tertentu secara manual.

```
invoke("CallSpecific", queueNumber: string, counterName: string, serviceName: string)
```

| Parameter     | Tipe     | Contoh       |
| ------------- | -------- | ------------ |
| `queueNumber` | `string` | `"A013"`     |
| `counterName` | `string` | `"Teller 1"` |
| `serviceName` | `string` | `"Teller"`   |

**Logika yang diharapkan backend:**

1. Cari `queueNumber` di `waitingList`
2. Pindahkan ke `servingList` dengan `calledAt = now()`
3. Broadcast `QueueCalled`
4. Broadcast `QueueUpdate`

---

#### `CompleteQueue`

Menandai antrian yang sedang dilayani sebagai selesai.

```
invoke("CompleteQueue", queueNumber: string, counterName: string)
```

| Parameter     | Tipe     | Contoh       |
| ------------- | -------- | ------------ |
| `queueNumber` | `string` | `"A012"`     |
| `counterName` | `string` | `"Teller 1"` |

**Logika yang diharapkan backend:**

1. Hapus item dari `servingList` berdasarkan `queueNumber` dan/atau `counterName`
2. (Opsional) Simpan ke tabel riwayat/histori
3. Broadcast `QueueUpdate`

---

#### `AddQueue`

Menambahkan nomor antrian baru ke daftar tunggu.

```
invoke("AddQueue", queueNumber: string, serviceName: string)
```

| Parameter     | Tipe     | Contoh     |
| ------------- | -------- | ---------- |
| `queueNumber` | `string` | `"A015"`   |
| `serviceName` | `string` | `"Teller"` |

**Logika yang diharapkan backend:**

1. Tambahkan ke `waitingList` dengan `registeredAt = now()`
2. Broadcast `QueueUpdate`

> **Catatan:** Frontend yang menentukan `queueNumber` sebelum memanggil `AddQueue`. Backend tidak perlu men-generate nomor antrian — frontend yang melakukannya berdasarkan prefix layanan dan counter lokal.

---

#### `SkipQueue`

Melewati / menghapus nomor antrian dari daftar tunggu (tanpa melayani).

```
invoke("SkipQueue", queueNumber: string)
```

| Parameter     | Tipe     | Contoh   |
| ------------- | -------- | -------- |
| `queueNumber` | `string` | `"A013"` |

**Logika yang diharapkan backend:**

1. Hapus item dari `waitingList`
2. Broadcast `QueueUpdate`

---

## 3. Data Model Referensi

### Tipe Layanan & Prefix Nomor Antrian

| Nama Layanan     | Prefix | Contoh Nomor    |
| ---------------- | ------ | --------------- |
| Teller           | `A`    | A001, A002, ... |
| Customer Service | `C`    | C001, C002, ... |
| Kredit           | `K`    | K001, K002, ... |
| Investasi        | `I`    | I001, I002, ... |
| Priority Banking | `P`    | P001, P002, ... |
| Trade Finance    | `F`    | F001, F002, ... |
| Safe Deposit Box | `S`    | S001, S002, ... |

**Format nomor antrian:** `[1 huruf kapital][3 digit zero-padded]`  
Contoh: `A001`, `C012`, `K100`

### Loket Default (Default Counters)

| Nama Loket | Layanan          |
| ---------- | ---------------- |
| Teller 1   | Teller           |
| Teller 2   | Teller           |
| CS 1       | Customer Service |
| Priority   | Priority Banking |

---

## 4. Halaman Frontend & Kegunaannya

| Route    | Nama          | Deskripsi                                                                                                                  |
| -------- | ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `/`      | Queue Display | Layar monitor/kiosk. Menampilkan `servingList` dan `waitingList`. Read-only, hanya menerima event dari server.             |
| `/admin` | Admin Panel   | Panel operator loket. Dapat memanggil, menyelesaikan, skip antrian, menambah antrian baru. Mengirim semua Hub invocations. |
| `/take`  | Ambil Nomor   | Halaman customer untuk mengambil nomor antrian. Memanggil `AddQueue`.                                                      |

---

## 5. Alur Penggunaan Lengkap

### Customer Mengambil Nomor

```
Customer (Take View)
  → pilih layanan
  → klik "Ambil Nomor"
  → Frontend: invoke("AddQueue", queueNumber, serviceName)
  → Backend: tambah ke waitingList, broadcast QueueUpdate
  → Semua client: tampilkan nomor baru di daftar tunggu
```

### Operator Memanggil Antrian Berikutnya

```
Operator (Admin View)
  → pilih loket
  → klik "Panggil Berikutnya"
  → Frontend: invoke("CallNext", counterName, serviceName)
  → Backend: ambil nomor pertama dari waitingList untuk serviceName
  → Backend: pindah ke servingList, broadcast QueueCalled + QueueUpdate
  → Display: perbarui serving/waiting list
  → Display + Admin: suara pengumuman TTS diputar
```

### Operator Menyelesaikan Layanan

```
Operator (Admin View)
  → klik "Selesai"
  → Frontend: invoke("CompleteQueue", queueNumber, counterName)
  → Backend: hapus dari servingList, broadcast QueueUpdate
```

---

## 6. Behaviour yang Harus Didukung Backend

1. **Broadcast ke semua:** Setiap perubahan state antrian harus di-broadcast ke **semua** client yang terhubung, bukan hanya si pengirim.
2. **Satu loket, satu nomor aktif:** `servingList` sebaiknya hanya memiliki satu entry per `counterName`. Jika `CallNext`/`CallSpecific` dipanggil saat loket sudah melayani, entri lama dapat di-replace.
3. **Urutan waiting list:** `waitingList` harus diurutkan berdasarkan `registeredAt` ascending (FIFO per layanan).
4. **State persistence:** State antrian sebaiknya disimpan di memori/database agar sinkron jika ada client baru yang connect. Kirimkan `QueueUpdate` ke client yang baru terhubung saat `OnConnectedAsync`.
5. **Datetime format:** Semua field waktu (`calledAt`, `registeredAt`) menggunakan **ISO 8601 UTC** (`2026-04-23T08:30:00.000Z`).

---

## 7. Variabel Environment Frontend

| Variabel               | Deskripsi               | Default                          |
| ---------------------- | ----------------------- | -------------------------------- |
| `VITE_SIGNALR_HUB_URL` | URL lengkap SignalR hub | `http://localhost:5000/queueHub` |

Konfigurasi di file `.env` atau `.env.local` pada project frontend:

```
VITE_SIGNALR_HUB_URL=https://your-backend-domain.com/queueHub
```

---

## 8. CORS

Backend **wajib** mengizinkan origin dari frontend. Contoh untuk development:

```
Origin: http://localhost:5173
```

SignalR memerlukan CORS yang dikonfigurasi dengan benar termasuk `AllowCredentials()` jika menggunakan autentikasi cookie/session.

---

## 9. Catatan Tambahan

- Frontend **tidak** menggunakan REST API — semua komunikasi dilakukan melalui SignalR.
- Frontend memiliki **mode offline/mock**: jika SignalR gagal terhubung, state dikelola secara lokal. Backend tidak perlu menangani hal ini.
- Event alias `ReceiveQueueCalled` dan `ReceiveQueueUpdate` didukung frontend untuk kompatibilitas. Gunakan nama primer (`QueueCalled`, `QueueUpdate`) untuk implementasi baru.
