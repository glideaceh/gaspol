function hitungWaktuTempuh(distanceStr) {
    const km = parseFloat(distanceStr.replace(/[^\d.]/g, ''));
    if (isNaN(km)) return "15-25 min"; 
    const waktuMin = Math.round(km * 3) + 10;
    const waktuMax = Math.round(km * 4) + 15;
    return `${waktuMin}-${waktuMax} min`;
}

function susunUlangStrukturCard(card) {
    const linkElement = card.querySelector('.item-nearby-link');
    
    if (linkElement && !card.querySelector('.item-nearby-content-right')) {
        
        // 1. Ekstraksi Data Mentah
        const titleEl = card.querySelector('.item-nearby-title') || card.querySelector('span');
        const distanceEl = card.querySelector('.item-nearby-distance');
        const imgElement = linkElement.querySelector('.item-nearby-image');

        const titleText = titleEl ? titleEl.innerText.trim() : "Toko Pilihan";
        
        // Bersihkan teks jarak dari emoji bawaan Jagel agar tidak bentrok dengan FontAwesome
        const distanceTextRaw = distanceEl ? distanceEl.innerText.trim() : "0.0 km";
        const distanceTextClean = distanceTextRaw.replace(/[^\d., km]/gi, '').trim();

        // 2. Cek Status Tutup
        const seluruhTeksKartu = card.innerText || "";
        const isTutup = seluruhTeksKartu.toLowerCase().includes('tutup') || seluruhTeksKartu.toLowerCase().includes('closed');

        // Kalkulasi Waktu Tempuh
        const waktuTempuhReal = hitungWaktuTempuh(distanceTextClean);

        // 3. Reset Layout
        linkElement.innerHTML = '';

        // --- SISI KIRI: PEMBUNGKUS GAMBAR ---
        const imgWrapper = document.createElement('div');
        imgWrapper.className = 'item-nearby-img-wrapper';
        
        if (imgElement) {
            imgWrapper.appendChild(imgElement);
        }

        // Jika tutup, aktifkan filter hitam putih dan munculkan floating label di tengah gambar
        if (isTutup) {
            imgWrapper.classList.add('img-tutup-mode');
            const floatingLabel = document.createElement('div');
            floatingLabel.className = 'closed-badge-image';
            floatingLabel.innerText = 'Di Luar Operasional';
            imgWrapper.appendChild(floatingLabel);
        }
        
        linkElement.appendChild(imgWrapper);

        // --- SISI KANAN: KONTEN TEKS ---
        const rightContent = document.createElement('div');
        rightContent.className = 'item-nearby-content-right';
        
        // Baris 1: Judul
        const titleDiv = document.createElement('div');
        titleDiv.className = 'item-nearby-title';
        titleDiv.innerText = titleText;
        rightContent.appendChild(titleDiv);

        // Baris 2: Subtitle Statis
        const subtitleDiv = document.createElement('div');
        subtitleDiv.className = 'item-nearby-subtitle';
        subtitleDiv.innerText = "Toko Sekitaran anda";
        rightContent.appendChild(subtitleDiv);

        // Baris 3: Meta Info (Badge, Jarak, Waktu Tempuh) sejajar dalam satu baris
        const metaRow = document.createElement('div');
        metaRow.className = 'item-nearby-meta-row';
        
        // Tentukan teks dan warna lencana status
        const teksBukaTutup = isTutup ? "Tutup" : "Buka";
        const classBukaTutup = isTutup ? "status-tutup" : "status-buka";

        metaRow.innerHTML = `
            <span class="badge-status ${classBukaTutup}">${teksBukaTutup}</span>
            <div class="meta-item"><i class="fas fa-map-marker-alt"></i> ${distanceTextClean}</div>
            <div class="meta-item"><i class="far fa-clock"></i> ${waktuTempuhReal}</div>
        `;
        
        rightContent.appendChild(metaRow);
        linkElement.appendChild(rightContent);
    }
}

document.querySelectorAll('.item-nearby-row').forEach(susunUlangStrukturCard);

function muatDariAPIRemi() {
    const btn = document.getElementById('btn-load-api');
    btn.innerText = "Memuat...";
    btn.disabled = true;

    let urlAPI = window.location.href;
    urlAPI += urlAPI.includes('?') ? '&page=2&p=2' : '?page=2&p=2';

    fetch(urlAPI)
        .then(response => response.text())
        .then(htmlText => {
            const parser = new DOMParser();
            const doc = parser.parseFromString(htmlText, 'text/html');
            const produkHalamanDua = doc.querySelectorAll('.item-nearby-row');
            const targetContainer = document.getElementById('produk-tambahan-api');
            const produkSudahAda = Array.from(document.querySelectorAll('#container-gofood .item-nearby-row')).map(el => el.id);

            produkHalamanDua.forEach((produk) => {
                if (!produkSudahAda.includes(produk.id)) {
                    const klon = produk.cloneNode(true);
                    susunUlangStrukturCard(klon); 
                    targetContainer.appendChild(klon);
                }
            });
            document.getElementById('tombol-container-api').style.display = 'none';
        })
        .catch(err => {
            console.error(err);
            btn.innerText = "Lihat Selengkapnya";
            btn.disabled = false;
        });
}

// ===
// FUNGSI BARU: Logika Cek Jika Tidak Ada Produk Terdekat di Sekitar User
// ===
function cekKetersediaanProduk() {
    const containerGofood = document.getElementById('container-gofood');
    // Memeriksa apakah ada element kartu produk bawaan dari Jagel
    const jumlahProduk = containerGofood.querySelectorAll('.item-nearby-row').length;

    if (jumlahProduk === 0) {
        // 1. Sembunyikan container tombol load more bawaan jika terdeteksi kosong
        const tombolApiContainer = document.getElementById('tombol-container-api');
        if (tombolApiContainer) {
            tombolApiContainer.style.display = 'none';
        }

        // 2. Buat Element Card Tampilan Kosong (Empty State)
        const emptyStateCard = document.createElement('div');
        emptyStateCard.className = 'empty-nearby-card';
        
        emptyStateCard.innerHTML = `
            <div class="empty-nearby-illustration">
                <img src="https://i.ibb.co.com/ZpCv95K1/Ilustrasi-3-D-Toko-Tanpa-Lokasi-Terdekat.png" alt="Tidak ada toko">
            </div>
            <h3 class="empty-nearby-text">Tidak ada toko penjual disekitaran anda.</h3>
            <p class="empty-nearby-subtext">Silakan ganti setelan GPS/lokasi Anda atau coba cari menu kuliner favorit Anda beberapa saat lagi.</p>
        `;

        // 3. Sisipkan komponen tepat di dalam container sebelum id produk tambahan api
        const targetPosisi = document.getElementById('produk-tambahan-api');
        containerGofood.insertBefore(emptyStateCard, targetPosisi);
    }
}

// Jalankan pengecekan setelah halaman termuat dan penyusunan kartu selesai
cekKetersediaanProduk()
