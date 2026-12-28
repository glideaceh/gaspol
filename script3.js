(function() {
    function hitungWaktuTempuh(distanceStr) {
        const km = parseFloat((distanceStr || '').replace(',', '.').replace(/[^\d.]/g, ''));
        if (isNaN(km)) return "15-25 min";
        const waktuMin = Math.round(km * 3) + 10;
        const waktuMax = Math.round(km * 4) + 15;
        return waktuMin + "-" + waktuMax + " min";
    }

    function bersihkanJudulDariStatus(teks) {
        if (!teks) return "Toko Pilihan";
        return teks
            .replace(/\b(buka|tutup|open|closed|sedang buka|sedang tutup)\b/gi, '')
            .replace(/[\(\)\[\]\|\-•]+\s*$/g, '')
            .replace(/^\s*[\(\)\[\]\|\-•]+/g, '')
            .replace(/\s{2,}/g, ' ')
            .trim() || "Toko Pilihan";
    }

    function susunUlangStrukturCard(card) {
        if (!card) return;
        const linkElement = card.querySelector('.item-nearby-link');

        if (linkElement && !card.querySelector('.item-nearby-content-right')) {
            // Cek status tutup/buka SEBELUM elemen bawaan dibersihkan
            const seluruhTeksKartu = (card.innerText || "").toLowerCase();
            const isTutup = seluruhTeksKartu.includes('tutup') || seluruhTeksKartu.includes('closed');

            const titleEl = card.querySelector('.item-nearby-title') || card.querySelector('span');
            const distanceEl = card.querySelector('.item-nearby-distance');
            const imgElement = linkElement.querySelector('.item-nearby-image') || linkElement.querySelector('img');

            // Ambil teks judul lalu hapus kata Buka/Tutup bawaan Jagel
            const titleRaw = titleEl ? titleEl.innerText.trim() : "Toko Pilihan";
            const titleText = bersihkanJudulDariStatus(titleRaw);

            const distanceTextRaw = distanceEl ? distanceEl.innerText.trim() : "0.0 km";
            const distanceTextClean = distanceTextRaw.replace(/[^\d., km]/gi, '').trim() || "0.0 km";

            const waktuTempuhReal = hitungWaktuTempuh(distanceTextClean);

            // Hapus semua elemen bawaan Jagel di dalam card selain link utama
            Array.from(card.children).forEach(function(child) {
                if (child !== linkElement) {
                    child.remove();
                }
            });

            // Kosongkan isi link lalu bangun ulang versi custom
            linkElement.innerHTML = '';

            // --- SISI KIRI: GAMBAR ---
            const imgWrapper = document.createElement('div');
            imgWrapper.className = 'item-nearby-img-wrapper';

            if (imgElement) {
                imgElement.classList.add('item-nearby-image');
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

            // --- SISI KANAN: KONTEN ---
            const rightContent = document.createElement('div');
            rightContent.className = 'item-nearby-content-right';

            const titleDiv = document.createElement('div');
            titleDiv.className = 'item-nearby-title';
            titleDiv.innerText = titleText;
            rightContent.appendChild(titleDiv);

            const subtitleDiv = document.createElement('div');
            subtitleDiv.className = 'item-nearby-subtitle';
            subtitleDiv.innerText = "Toko Sekitaran anda";
            rightContent.appendChild(subtitleDiv);

            const metaRow = document.createElement('div');
            metaRow.className = 'item-nearby-meta-row';

            const teksBukaTutup = isTutup ? "Tutup" : "Buka";
            const classBukaTutup = isTutup ? "status-tutup" : "status-buka";

            metaRow.innerHTML =
                '<span class="badge-status ' + classBukaTutup + '">' + teksBukaTutup + '</span>' +
                '<div class="meta-item"><i class="fas fa-map-marker-alt"></i> ' + distanceTextClean + '</div>' +
                '<div class="meta-item"><i class="far fa-clock"></i> ' + waktuTempuhReal + '</div>';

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

    function inisialisasiTokoTerdekat() {
        const container = document.getElementById('container-gofood');
        if (!container) return;
        container.querySelectorAll('.item-nearby-row').forEach(susunUlangStrukturCard);
        cekKetersediaanProduk();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inisialisasiTokoTerdekat);
    } else {
        inisialisasiTokoTerdekat();
    }

    window.muatDariAPIRemi = function() {
        const btn = document.getElementById('btn-load-api');
        if (btn) {
            btn.innerText = "Memuat...";
            btn.disabled = true;
        }

        let urlAPI = window.location.href;
        urlAPI += urlAPI.includes('?') ? '&page=2&p=2' : '?page=2&p=2';

        fetch(urlAPI)
            .then(function(response) { return response.text(); })
            .then(function(htmlText) {
                const parser = new DOMParser();
                const doc = parser.parseFromString(htmlText, 'text/html');
                const produkHalamanDua = doc.querySelectorAll('.item-nearby-row');
                const targetContainer = document.getElementById('produk-tambahan-api');
                const produkSudahAda = Array.from(document.querySelectorAll('#container-gofood .item-nearby-row')).map(function(el) { return el.id; });

                if (targetContainer && produkHalamanDua.length > 0) {
                    targetContainer.style.display = 'flex';
                }

                produkHalamanDua.forEach(function(produk) {
                    if (!produk.id || !produkSudahAda.includes(produk.id)) {
                        const klon = produk.cloneNode(true);
                        susunUlangStrukturCard(klon);
                        if (targetContainer) targetContainer.appendChild(klon);
                    }
                });

                const tombolApiContainer = document.getElementById('tombol-container-api');
                if (tombolApiContainer) {
                    tombolApiContainer.style.display = 'none';
                }

                cekKetersediaanProduk();
            })
            .catch(function(err) {
                console.error(err);
                if (btn) {
                    btn.innerText = "Lihat Selengkapnya";
                    btn.disabled = false;
                }
            });
    };
})();
