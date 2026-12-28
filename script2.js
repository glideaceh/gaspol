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

        // Bersihkan teks jarak dari emoji bawaan agar tidak bentrok dengan FontAwesome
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

function cekKetersediaanProduk() {
    const containerGofood = document.getElementById('container-gofood');
    const emptyStateCard = document.getElementById('empty-nearby-state');
    const tombolApiContainer = document.getElementById('tombol-container-api');

    if (!containerGofood || !emptyStateCard) return;

    const jumlahProduk = containerGofood.querySelectorAll('.item-nearby-row').length;

    if (jumlahProduk === 0) {
        emptyStateCard.style.display = 'flex';
        if (tombolApiContainer) {
            tombolApiContainer.style.display = 'none';
        }
    } else {
        emptyStateCard.style.display = 'none';
    }
}

document.querySelectorAll('.item-nearby-row').forEach(susunUlangStrukturCard);
cekKetersediaanProduk();

function muatDariAPIRemi() {
    const btn = document.getElementById('btn-load-api');
    if (btn) {
        btn.innerText = "Memuat...";
        btn.disabled = true;
    }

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
                if (!produk.id || !produkSudahAda.includes(produk.id)) {
                    const klon = produk.cloneNode(true);
                    susunUlangStrukturCard(klon);
                    targetContainer.appendChild(klon);
                }
            });

            const tombolApiContainer = document.getElementById('tombol-container-api');
            if (tombolApiContainer) {
                tombolApiContainer.style.display = 'none';
            }

            cekKetersediaanProduk();
        })
        .catch(err => {
            console.error(err);
            if (btn) {
                btn.innerText = "Lihat Selengkapnya";
                btn.disabled = false;
            }
        });
}
