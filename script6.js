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

// ==========================================
        // 2. LOGIKA LEVEL & VOUCHER
        // ==========================================
        async function getExpiryFromServer(userId, levelName) {
            try {
                const response = await fetch(`${WEB_APP_URL}?userId=${userId}&level=${levelName}`);
                return await response.text();
            } catch (e) {
                let d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString();
            }
        }

        function handleVoucherClick(event, levelName, expiryDateStr) {
            const now = new Date(); const expiryDate = new Date(expiryDateStr);
            if (now > expiryDate) {
                event.preventDefault();
                if(typeof Swiper !== 'undefined' && mainSwiper.autoplay) mainSwiper.autoplay.stop();
                const timeFormatted = expiryDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                const dateFormatted = expiryDate.toLocaleDateString('id-ID');

                if(typeof Swal !== 'undefined') {
                    Swal.fire({
                        title: '<span style="color:#e74c3c">Voucher Kadaluarsa!</span>',
                        html: `Maaf, voucher level <b>${levelName}</b> Anda telah berakhir pada ${dateFormatted} pukul ${timeFormatted}.`,
                        icon: 'error', confirmButtonText: 'Oke, Mengerti', confirmButtonColor: '#3085d6'
                    });
                } else { alert(`Maaf, voucher level ${levelName} Anda telah berakhir.`); }
                return false;
            }
            return true;
        }

//WhatsApp Admin
(function () {
    const ADMIN_APP_LINK = "action://act/admin";
    const ADMIN_WA_LINK = "action://p/6b33b67e14d7b";
    const APP_NAME = "Gasspol";

    // 1. Inject CSS secara otomatis
    const style = document.createElement("style");
    style.textContent = `
        .admin-sheet-overlay {
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.52);
            backdrop-filter: blur(2px);
            -webkit-backdrop-filter: blur(2px);
            z-index: 99990;
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
            transition: opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.32s ease;
        }
        .admin-sheet-overlay.show {
            opacity: 1;
            visibility: visible;
            pointer-events: auto;
        }
        .admin-sheet-container {
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            width: 100%;
            max-width: 520px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 24px 24px 0 0;
            padding: 12px 20px 28px;
            box-sizing: border-box;
            z-index: 99995;
            box-shadow: 0 -10px 35px rgba(0, 0, 0, 0.16);
            transform: translateY(105%);
            opacity: 0.92;
            pointer-events: none;
            transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease;
            font-family: 'Poppins', sans-serif;
        }
        .admin-sheet-container.show {
            transform: translateY(0);
            opacity: 1;
            pointer-events: auto;
        }
        .admin-sheet-handle {
            width: 44px;
            height: 5px;
            border-radius: 999px;
            background: #d1d5db;
            margin: 0 auto 18px;
            cursor: pointer;
        }
        .admin-sheet-title {
            margin: 0;
            text-align: center;
            font-size: 19px;
            font-weight: 700;
            color: #111827;
            letter-spacing: -0.2px;
        }
        .admin-sheet-subtitle {
            margin: 6px 0 22px;
            text-align: center;
            font-size: 13px;
            font-weight: 400;
            color: #6b7280;
        }
        .admin-sheet-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        .admin-sheet-item {
            display: flex;
            align-items: center;
            gap: 14px;
            padding: 14px 16px;
            border-radius: 16px;
            text-decoration: none;
            transition: transform 0.18s ease, filter 0.18s ease;
            -webkit-tap-highlight-color: transparent;
        }
        .admin-sheet-item:active {
            transform: scale(0.98);
            filter: brightness(0.97);
        }
        .admin-sheet-item.item-app { background: #fff3ee; }
        .admin-sheet-item.item-wa { background: #e9fbf0; }
        .admin-sheet-icon {
            width: 46px;
            height: 46px;
            border-radius: 13px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            color: #ffffff;
            font-size: 24px;
        }
        .admin-sheet-item.item-app .admin-sheet-icon {
            background: linear-gradient(135deg, #ff8a5b, #f96d38);
            box-shadow: 0 4px 12px rgba(249, 109, 56, 0.28);
        }
        .admin-sheet-item.item-wa .admin-sheet-icon {
            background: linear-gradient(135deg, #25d366, #16a34a);
            box-shadow: 0 4px 12px rgba(22, 163, 74, 0.25);
        }
        .admin-sheet-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
        }
        .admin-sheet-text strong {
            font-size: 15.5px;
            font-weight: 700;
            color: #111827;
            line-height: 1.25;
        }
        .admin-sheet-text span {
            font-size: 12px;
            font-weight: 400;
            color: #6b7280;
            line-height: 1.3;
        }
    `;
    document.head.appendChild(style);

    // 2. Buat elemen HTML pop-up secara otomatis saat dibutuhkan
    function ensureAdminSheetDOM() {
        if (document.getElementById("adminSheetContainer")) return;

        const overlay = document.createElement("div");
        overlay.className = "admin-sheet-overlay";
        overlay.id = "adminSheetOverlay";
        overlay.onclick = () => window.toggleAdminSheet(false);

        const container = document.createElement("div");
        container.className = "admin-sheet-container";
        container.id = "adminSheetContainer";
        container.setAttribute("role", "dialog");
        container.setAttribute("aria-modal", "true");
        container.innerHTML = `
            <div class="admin-sheet-handle" onclick="toggleAdminSheet(false)"></div>
            <h3 class="admin-sheet-title">Hubungi Admin ${APP_NAME}</h3>
            <p class="admin-sheet-subtitle">Pilih metode yang paling nyaman untuk kamu</p>
            <div class="admin-sheet-list">
                <a href="${ADMIN_APP_LINK}" class="admin-sheet-item item-app" onclick="toggleAdminSheet(false)">
                    <div class="admin-sheet-icon"><i class='bx bx-message-rounded-dots'></i></div>
                    <div class="admin-sheet-text">
                        <strong>Chat di Aplikasi</strong>
                        <span>Respon langsung dari sistem ${APP_NAME}</span>
                    </div>
                </a>
                <a href="${ADMIN_WA_LINK}" class="admin-sheet-item item-wa" onclick="toggleAdminSheet(false)">
                    <div class="admin-sheet-icon"><i class='bx bxl-whatsapp'></i></div>
                    <div class="admin-sheet-text">
                        <strong>WhatsApp Admin</strong>
                        <span>Langsung terhubung ke WhatsApp</span>
                    </div>
                </a>
            </div>
        `;

        document.body.appendChild(overlay);
        document.body.appendChild(container);
    }

    // 3. Fungsi global buka/tutup
    window.toggleAdminSheet = function (show) {
        ensureAdminSheetDOM();
        const overlay = document.getElementById("adminSheetOverlay");
        const container = document.getElementById("adminSheetContainer");
        if (!overlay || !container) return;

        if (show) {
            requestAnimationFrame(() => {
                overlay.classList.add("show");
                container.classList.add("show");
            });
            document.body.style.overflow = "hidden";
        } else {
            overlay.classList.remove("show");
            container.classList.remove("show");
            document.body.style.overflow = "";
        }
    };

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") window.toggleAdminSheet(false);
    });
})();
                    
