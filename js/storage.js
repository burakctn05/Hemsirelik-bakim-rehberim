/**
 * Hemşirelik Rehberi - LocalStorage & Export Utilities
 */

const STORAGE_KEY = 'bakimrehberim_saved_plans';

window.getSavedPlans = function () {
    try {
        let data = localStorage.getItem(STORAGE_KEY);
        if (!data) data = localStorage.getItem('nursiplan_saved_plans');
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error('Saved plans read error:', e);
        return [];
    }
};

window.savePlanToStorage = function (planObject) {
    const plans = window.getSavedPlans();
    if (!planObject.id) {
        planObject.id = 'plan_' + Date.now();
        planObject.createdAt = new Date().toLocaleDateString('tr-TR', {
            year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
    }

    const index = plans.findIndex(p => p.id === planObject.id);
    if (index >= 0) {
        plans[index] = planObject;
    } else {
        plans.unshift(planObject);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return planObject;
};

window.deletePlanFromStorage = function (planId) {
    let plans = window.getSavedPlans();
    plans = plans.filter(p => p.id !== planId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return plans;
};

window.generatePlanFormattedText = function (planObject) {
    const academic = planObject.academicInfo || {};
    let text = `====================================================\n`;
    text += `       HEMŞİRELİK BAKIM PLANI - HEMŞİRELİK REHBERİ\n`;
    text += `====================================================\n\n`;

    if (academic.university || academic.faculty || academic.course || academic.instructor || academic.hospital || academic.student || academic.date) {
        text += `[AKADEMİK STAJ & ÜST BİLGİ]\n`;
        if (academic.university) text += `Üniversite: ${academic.university}\n`;
        if (academic.faculty) text += `Fakülte / Bölüm: ${academic.faculty}\n`;
        if (academic.course) text += `Dersin Adı: ${academic.course}\n`;
        if (academic.instructor) text += `Sorumlu Öğretim Elemanı: ${academic.instructor}\n`;
        if (academic.hospital) text += `Staj Hastanesi / Servis: ${academic.hospital}\n`;
        if (academic.student) text += `Öğrenci Adı Soyadı & No: ${academic.student}\n`;
        if (academic.date) text += `Staj Tarihi: ${academic.date}\n`;
        text += `----------------------------------------------------\n\n`;
    }

    text += `[HASTA BİLGİLERİ]\n`;
    text += `Adı Soyadı: ${planObject.patientInfo?.name || '-'}\n`;
    text += `Yaş / Cinsiyet: ${planObject.patientInfo?.age || '-'} / ${planObject.patientInfo?.gender || '-'}\n`;
    text += `Tıbbi Tanı: ${planObject.patientInfo?.diagnosis || '-'}\n`;
    text += `Oda / Servis: ${planObject.patientInfo?.room || '-'}\n\n`;

    text += `====================================================\n`;
    text += `BAKIM PLANI DETAYLARI\n`;
    text += `====================================================\n\n`;

    (planObject.carePlans || []).forEach((cp, index) => {
        text += `--- TANI #${index + 1}: ${cp.diagnosisTitle || cp.diagnosisId} ---\n`;
        text += `• ETIYOLOJİ: ${cp.etiology}\n`;
        text += `• BELİRTİ VE BULGULAR: ${cp.symptoms}\n`;
        text += `• HEDEFLER (NOC):\n`;
        (cp.noc || []).forEach(n => text += `   - ${n}\n`);
        text += `• GİRİŞİMLER (NIC):\n`;
        (cp.nic || []).forEach(n => text += `   - ${n}\n`);
        text += `• DEĞERLENDİRME: ${cp.evaluationStatus || 'Henüz yapılmadı'}\n\n`;
    });

    return text;
};

/**
 * Toast Notification Popup Helper
 */
window.showToast = function (message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    let icon = '✅';
    if (type === 'danger') icon = '❌';
    else if (type === 'info') icon = 'ℹ️';

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
};

window.copyPlanToClipboard = function (planObject) {
    const text = window.generatePlanFormattedText(planObject);
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => {
            window.showToast('📋 Bakım planı metni panoya kopyalandı! Word/WhatsApp üzerine yapıştırabilirsiniz.', 'success');
        }).catch(() => {
            window.fallbackCopyText(text);
        });
    } else {
        window.fallbackCopyText(text);
    }
};

window.fallbackCopyText = function (text) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
        document.execCommand('copy');
        window.showToast('📋 Bakım planı metni panoya kopyalandı!', 'success');
    } catch (err) {
        window.showToast('Kopyalama yapılamadı, lütfen metin indirmeyi kullanınız.', 'danger');
    }
    document.body.removeChild(textArea);
};

window.exportPlanAsText = function (planObject) {
    const text = window.generatePlanFormattedText(planObject);
    const dataStr = "data:text/plain;charset=utf-8," + encodeURIComponent(text);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Bakim_Plani_${planObject.patientInfo?.name || 'Hasta'}.txt`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    window.showToast('📄 Metin dosyası (.txt) indirildi.', 'info');
};

window.exportPlanAsJSON = function (planObject) {
    const jsonStr = JSON.stringify(planObject, null, 2);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(jsonStr);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `BakimRehberim_Yedek_${planObject.patientInfo?.name || 'Vaka'}.json`);

    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    window.showToast('📤 JSON yedek dosyası indirildi.', 'success');
};

window.importPlanFromJSON = function (jsonString) {
    try {
        const parsed = JSON.parse(jsonString);
        if (parsed && (parsed.patientInfo || parsed.carePlans)) {
            window.savePlanToStorage(parsed);
            window.showToast('📥 Bakım planı yedeği başarıyla içe aktarıldı!', 'success');
            return parsed;
        } else {
            throw new Error('Geçersiz plan formatı.');
        }
    } catch (e) {
        window.showToast('❌ JSON dosyası okunamadı veya format geçersiz.', 'danger');
        return null;
    }
};

window.exportPlanAsWord = function (planObject) {
    const p = planObject || (window.carePlanBuilder ? window.carePlanBuilder.currentPlan : {});
    const info = p.patientInfo || {};
    const vitals = info.vitals || {};
    const academic = p.academicInfo || {};
    const safeName = (info.name || 'Hasta').replace(/[/\\?%*:|"<>]/g, '_').trim() || 'Hasta';

    let academicTableHtml = '';
    if (academic.university || academic.faculty || academic.course || academic.instructor || academic.hospital || academic.student || academic.date) {
        academicTableHtml = `
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16pt; border: 2px solid #0d9488;">
            <thead>
                <tr>
                    <th colspan="2" style="background-color: #0d9488; color: #ffffff; text-align: center; padding: 8pt; font-size: 13pt;">
                        ${academic.university ? academic.university.toUpperCase() : 'AKADEMİK STAJ & KLİNİK ÜST BİLGİ'}
                    </th>
                </tr>
            </thead>
            <tbody>
                ${academic.faculty ? `<tr><td colspan="2" style="background-color: #f0fdf4; color: #0f766e; text-align: center; font-weight: bold; padding: 6pt; font-size: 11pt;">${academic.faculty}</td></tr>` : ''}
                <tr>
                    <td style="width: 50%; background-color: #f8fafc; padding: 6pt;"><strong>Dersin Adı:</strong> ${academic.course || '-'}</td>
                    <td style="width: 50%; background-color: #f8fafc; padding: 6pt;"><strong>Sorumlu Öğretim Elemanı:</strong> ${academic.instructor || '-'}</td>
                </tr>
                <tr>
                    <td style="width: 50%; background-color: #f8fafc; padding: 6pt;"><strong>Staj Yapılan Hastane / Servis:</strong> ${academic.hospital || '-'}</td>
                    <td style="width: 50%; background-color: #f8fafc; padding: 6pt;"><strong>Öğrenci Adı Soyadı & No:</strong> ${academic.student || '-'}</td>
                </tr>
                ${academic.date ? `<tr><td colspan="2" style="background-color: #f8fafc; padding: 6pt;"><strong>Staj / Bakım Planı Tarihi:</strong> ${academic.date}</td></tr>` : ''}
            </tbody>
        </table>`;
    }

    let bmiText = '';
    if (info.weight && info.height) {
        const w = parseFloat(info.weight);
        const h = parseFloat(info.height) / 100;
        if (w > 0 && h > 0) {
            const bmi = (w / (h * h)).toFixed(1);
            bmiText = ` | Kilo: ${info.weight} kg, Boy: ${info.height} cm (VKİ: ${bmi} kg/m²)`;
        }
    }

    let html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset="utf-8"><title>Hemşirelik Bakım Planı - ${safeName}</title>
    <!--[if gte mso 9]><xml>
      <w:WordDocument>
        <w:View>Print</w:View>
        <w:Zoom>95</w:Zoom>
        <w:DoNotOptimizeForBrowser/>
      </w:WordDocument>
    </xml><![endif]-->
    <style>
        @page WordSection1 {
            size: 297mm 210mm;
            mso-page-orientation: landscape;
            margin: 1.2cm 1.2cm 1.2cm 1.2cm;
        }
        div.WordSection1 { page: WordSection1; }
        body { font-family: 'Calibri', 'Segoe UI', Arial, sans-serif; font-size: 10pt; color: #1e293b; line-height: 1.38; margin: 0; }
        h1 { font-size: 16pt; text-align: center; color: #0d9488; margin: 0 0 3pt 0; }
        p.sub { font-size: 9.5pt; text-align: center; color: #64748b; margin-top: 0; margin-bottom: 12pt; }
        table { width: 100%; border-collapse: collapse; table-layout: fixed; margin-bottom: 12pt; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th, td { border: 1px solid #94a3b8; padding: 6pt 7pt; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word; font-size: 9.5pt; }
        th { background-color: #0d9488; color: #ffffff; font-weight: bold; text-align: center; font-size: 10pt; }
        .info-table td { background-color: #f8fafc; font-size: 9.8pt; }
    </style>
    </head>
    <body>
    <div class="WordSection1">
        ${academicTableHtml}

        <h1>T.C. HEMŞİRELİK BAKIM PLANI</h1>
        <p class="sub">Hemşirelik Rehberi - NANDA-I, NIC & NOC Klinik Karar Destek Formu</p>

        <table class="info-table">
            <tr>
                <td style="width: 50%;"><strong>Hasta Adı Soyadı:</strong> ${info.name || '-'}</td>
                <td style="width: 50%;"><strong>Yaş / Cinsiyet:</strong> ${info.age || '-'} / ${info.gender || '-'}${bmiText}</td>
            </tr>
            <tr>
                <td><strong>Tıbbi Tanı / Operasyon:</strong> ${info.diagnosis || '-'}</td>
                <td><strong>Klinik / Oda No:</strong> ${info.room || '-'}</td>
            </tr>
            <tr>
                <td colspan="2"><strong>Yaşam Bulguları:</strong> ${[
            vitals.ates ? `Ateş: ${vitals.ates}°C` : '',
            vitals.spo2 ? `SpO2: %${vitals.spo2}` : '',
            (vitals.tansiyonSystolic && vitals.tansiyonDiastolic) ? `Tansiyon: ${vitals.tansiyonSystolic}/${vitals.tansiyonDiastolic} mmHg` : '',
            vitals.nabiz ? `Nabız: ${vitals.nabiz}/dk` : '',
            vitals.solunum ? `Solunum: ${vitals.solunum}/dk` : '',
            (vitals.agri && vitals.agri !== '0') ? `Ağrı Skoru: ${vitals.agri}/10` : ''
        ].filter(Boolean).join(' | ') || 'Belirtilmedi'}</td>
            </tr>
        </table>
        ${(() => {
            const gEntries = Object.entries(plan.gordonFSO || {}).filter(([, val]) => val && String(val).trim());
            if (!gEntries.length) return '';
            return `<table class="info-table" style="margin-top: 6pt;">
                <tr><td colspan="2" style="background-color:#0d9488; color:#ffffff; font-weight:bold;">📋 Gordon'un Fonksiyonel Sağlık Örüntüleri (FSÖ) Değerlendirmesi</td></tr>
                ${gEntries.map(([k, val]) => `<tr><td style="width:35%;"><strong>${k}</strong></td><td style="width:65%;">${val}</td></tr>`).join('')}
            </table>`;
        })()}

        <table>
            <thead>
                <tr>
                    <th style="width: 20%;">Hemşirelik Tanısı (NANDA-I)</th>
                    <th style="width: 20%;">İlişkili Faktörler & Belirtiler (PES)</th>
                    <th style="width: 21%;">Hedefler (NOC & Likert Skalası)</th>
                    <th style="width: 29%;">Girişimler (NIC, Sıklık & Otonomi)</th>
                    <th style="width: 10%;">Değerlendirme</th>
                </tr>
            </thead>
            <tbody>`;

    const carePlans = p.carePlans || [];
    if (carePlans.length === 0) {
        html += `<tr><td colspan="5" style="text-align:center; padding: 20pt; color: #64748b;">Henüz bakım planına tanı eklenmedi.</td></tr>`;
    } else {
        const nandaList = window.NANDA_DIAGNOSES || [];
        carePlans.forEach((cp, idx) => {
            const origDiag = nandaList.find(d => d.id === cp.diagnosisId);
            const rationalesList = origDiag ? (origDiag.rationales || []) : [];
            const isMain = cp.isMainPlan !== false;
            const badgeLabel = isMain ? `[Ana Plan #${idx + 1}]` : `[Yan Plan #${idx + 1}]`;
            const nocText = (cp.noc || []).map(n => `• ${n}`).join('<br>');
            const nicText = (cp.nic || []).map((n, idxNic) => {
                const autonomy = window.getNicAutonomyInfo ? window.getNicAutonomyInfo(n) : { cleanText: n, badgeHtml: '' };
                const r = rationalesList.length > 1 ? rationalesList[idxNic] : null;
                return `• ${autonomy.cleanText}${r ? `<br><span style="color:#0284c7; font-size:8.5pt; font-style:italic;">Gerekçe: ${r}</span>` : ''}`;
            }).join('<br><br>');
            const sharedRat = rationalesList.length === 1 ? `<br><span style="color:#0284c7; font-size:8.5pt; font-style:italic;"><strong>Bilimsel Gerekçe:</strong> ${rationalesList[0]}</span>` : '';
            const scoreInfo = cp.scoreBefore && cp.scoreTarget ? `<br><small style="color:#0d9488;"><strong>[Puan: Önce ${cp.scoreBefore}/5 ➔ Hedef ${cp.scoreTarget}/5]</strong></small>` : '';
            const freqInfo = cp.frequency ? `<br><small style="color:#2563eb;"><strong>[Sıklık: ${cp.frequency}]</strong></small>` : '';

            html += `
                <tr>
                    <td>
                        <strong style="color: #0d9488;">${badgeLabel}</strong><br>
                        <strong>${cp.diagnosisTitle || cp.diagnosisId}</strong>
                    </td>
                    <td><strong>Etiyoloji:</strong> ${cp.etiology || '-'}<br><br><strong>Belirtiler:</strong> ${cp.symptoms || '-'}</td>
                    <td>${nocText}${scoreInfo}</td>
                    <td>${nicText}${sharedRat}${freqInfo}</td>
                    <td style="text-align: center;"><strong>${cp.evaluationStatus || 'Hedefe Ulaşıldı'}</strong></td>
                </tr>`;
        });
    }

    html += `
            </tbody>
        </table>
        <br><br>
        <table>
            <tr>
                <td style="width: 50%; border: none;"><strong>👨‍🎓 Öğrenci / İntörn Hemşire İmza:</strong><br><br>___________________________</td>
                <td style="width: 50%; border: none;"><strong>👩‍🏫 Sorumlu Danışman Öğretim Elemanı İmza:</strong><br><br>___________________________</td>
            </tr>
        </table>
        <br>
        <div style="padding:10px 14px; border:1px solid #059669; background:#ecfdf5; text-align:center; font-size:9pt; color:#047857; font-style:italic;">
            "Bu bakım planı NANDA International 2024-2026 Taksonomisi, NIC (Nursing Interventions Classification 8th Ed.) ve NOC (Nursing Outcomes Classification 7th Ed.) klinik karar destek standartlarına uygun olarak oluşturulmuştur."
        </div>
    </div>
    </body>
    </html>`;

    try {
        const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const downloadAnchor = document.createElement('a');
        downloadAnchor.href = url;
        downloadAnchor.download = `Bakim_Plani_${safeName}.doc`;
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (window.showToast) window.showToast(`📝 "${safeName}" Word (.doc) belgesi başarıyla indirildi!`, 'success');
    } catch (e) {
        console.error('Word export error:', e);
        if (window.showToast) window.showToast('❌ Word belgesi indirilirken hata oluştu.', 'danger');
    }
};

window._ensureHtml2PdfLoaded = function () {
    if (typeof html2pdf !== 'undefined') return Promise.resolve();
    if (window._html2pdfPromise) return window._html2pdfPromise;
    window._html2pdfPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'js/html2pdf.bundle.min.js';
        s.async = true;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('html2pdf yüklenemedi'));
        document.head.appendChild(s);
    });
    return window._html2pdfPromise;
};

window.exportPlanAsPDF = function (planObject) {
    if (typeof html2pdf === 'undefined') {
        const pdfBtn = document.getElementById('export-pdf-btn');
        const prevHtml = pdfBtn ? pdfBtn.innerHTML : '';
        if (pdfBtn) { pdfBtn.disabled = true; pdfBtn.innerHTML = '⏳ PDF Motoru Yükleniyor...'; }
        window._ensureHtml2PdfLoaded().then(() => {
            if (pdfBtn) { pdfBtn.disabled = false; pdfBtn.innerHTML = prevHtml; }
            window.exportPlanAsPDF(planObject);
        }).catch(() => {
            if (pdfBtn) { pdfBtn.disabled = false; pdfBtn.innerHTML = prevHtml; }
            if (window.showToast) window.showToast('ℹ️ Yazdırma penceresinden "PDF olarak kaydet" seçebilirsiniz.', 'info');
            window.print();
        });
        return;
    }

    const p = planObject || (window.carePlanBuilder ? window.carePlanBuilder.currentPlan : {});
    const info = p.patientInfo || {};
    const safeName = (info.name || 'Hasta').replace(/[/\\?%*:|"<>]/g, '_').trim() || 'Hasta';
    const filename = `Bakim_Plani_${safeName}.pdf`;
    const dateStr = new Date().toLocaleDateString('tr-TR');

    if (window.showToast) window.showToast('⏳ Renkli PDF belgesi hazırlanıyor, lütfen bekleyin...', 'info');

    // Check if html2pdf is available
    if (typeof html2pdf !== 'undefined') {
        const currentPlan = p;
        if (!currentPlan || !currentPlan.carePlans || currentPlan.carePlans.length === 0) {
            if (window.showToast) window.showToast('⚠️ İndirilecek bakım planı verisi bulunamadı. Lütfen önce plan oluşturun.', 'warning');
            return;
        }

        const pdfBtn = document.getElementById('export-pdf-btn');
        const originalPdfBtnHtml = pdfBtn ? pdfBtn.innerHTML : '';
        if (pdfBtn) {
            pdfBtn.disabled = true;
            pdfBtn.setAttribute('aria-busy', 'true');
            pdfBtn.innerHTML = '⏳ PDF Hazırlanıyor...';
        }

        const pInfo = currentPlan.patientInfo || {};
        const vInfo = pInfo.vitals || {};
        const acInfo = currentPlan.academicInfo || {};
        const hasAcademic = acInfo.university || acInfo.faculty || acInfo.course || acInfo.instructor || acInfo.hospital || acInfo.student;

        const vitalsList = [];
        if (vInfo.ates) vitalsList.push(`Ateş: ${vInfo.ates}°C`);
        if (vInfo.tansiyonSystolic && vInfo.tansiyonDiastolic) vitalsList.push(`TA: ${vInfo.tansiyonSystolic}/${vInfo.tansiyonDiastolic} mmHg`);
        if (vInfo.nabiz) vitalsList.push(`Nabız: ${vInfo.nabiz}/dk`);
        if (vInfo.solunum) vitalsList.push(`Solunum: ${vInfo.solunum}/dk`);
        if (vInfo.spo2) vitalsList.push(`SpO2: %${vInfo.spo2}`);
        if (vInfo.agri && vInfo.agri !== '0') vitalsList.push(`Ağrı (VAS): ${vInfo.agri}/10`);
        const vitalsStr = vitalsList.length > 0 ? vitalsList.join(' | ') : 'Normal Sınırlarda / Belirtilmedi';

        let bmiPrintStr = '';
        if (pInfo.weight && pInfo.height && window.calculateBMI) {
            const bmiRes = window.calculateBMI(parseFloat(pInfo.weight), parseFloat(pInfo.height));
            if (bmiRes) bmiPrintStr = ` | Boy/Kilo: ${pInfo.height}cm, ${pInfo.weight}kg (VKİ: ${bmiRes.bmi} - ${bmiRes.status})`;
        }

        const academicBannerHtml = hasAcademic ? `
            <div style="border: 1.5px solid #0f172a; border-radius: 6px; padding: 8px 12px; margin-bottom: 8px; background: #f8fafc;">
                <div style="text-align: center; border-bottom: 1.5px solid #0d9488; padding-bottom: 4px; margin-bottom: 6px;">
                    <div style="font-size: 12px; font-weight: 800; color: #0f172a; text-transform: uppercase;">${acInfo.university || 'ÜNİVERSİTE / KURUM BELİRTİLMEDİ'}</div>
                    <div style="font-size: 10.5px; font-weight: 700; color: #0d9488;">${acInfo.faculty || 'Sağlık Bilimleri Fakültesi - Hemşirelik Bölümü'}</div>
                    ${acInfo.course ? `<div style="font-size: 10px; font-weight: 600; color: #334155;">📚 Ders / Klinik Staj: ${acInfo.course}</div>` : ''}
                </div>
                <table style="width: 100%; border-collapse: collapse; font-size: 9.5px; color: #1e293b;">
                    <tr>
                        <td style="padding: 2px 4px; width: 50%;"><strong>👩‍🎓 Öğrenci Hemşire:</strong> ${acInfo.student || '................................'}</td>
                        <td style="padding: 2px 4px; width: 50%;"><strong>👨‍🏫 Sorumlu Öğr. Elemanı:</strong> ${acInfo.instructor || '................................'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 2px 4px;"><strong>🏥 Uygulama Kliniği:</strong> ${acInfo.hospital || pInfo.room || '................................'}</td>
                        <td style="padding: 2px 4px;"><strong>📅 Bakım Tarihi:</strong> ${acInfo.date ? new Date(acInfo.date).toLocaleDateString('tr-TR') : dateStr}</td>
                    </tr>
                </table>
            </div>
        ` : '';

        const colgroupHtml = `
            <colgroup>
                <col style="width: 20%;">
                <col style="width: 20%;">
                <col style="width: 21%;">
                <col style="width: 29%;">
                <col style="width: 10%;">
            </colgroup>
        `;

        const tableHeadHtml = `
            <thead>
                <tr>
                    <th style="background:#0d9488;color:#ffffff;font-weight:700;font-size:10px;padding:6px 7px;border:1px solid #0f766e;text-align:center;">Hemşirelik Tanısı<br><span style="font-weight:400;font-size:8.5px;">(NANDA-I 2024-2026)</span></th>
                    <th style="background:#0d9488;color:#ffffff;font-weight:700;font-size:10px;padding:6px 7px;border:1px solid #0f766e;text-align:center;">Nedenler &amp; Belirtiler<br><span style="font-weight:400;font-size:8.5px;">(Etiyoloji &amp; Semptomlar)</span></th>
                    <th style="background:#0d9488;color:#ffffff;font-weight:700;font-size:10px;padding:6px 7px;border:1px solid #0f766e;text-align:center;">Beklenen Sonuçlar<br><span style="font-weight:400;font-size:8.5px;">(NOC + Likert 1-5)</span></th>
                    <th style="background:#0d9488;color:#ffffff;font-weight:700;font-size:10px;padding:6px 7px;border:1px solid #0f766e;text-align:center;">Hemşirelik Girişimleri<br><span style="font-weight:400;font-size:8.5px;">(NIC &amp; Bilimsel Gerekçe)</span></th>
                    <th style="background:#0d9488;color:#ffffff;font-weight:700;font-size:10px;padding:6px 7px;border:1px solid #0f766e;text-align:center;">Değerlendirme<br><span style="font-weight:400;font-size:8.5px;">(Klinik Sonuç)</span></th>
                </tr>
            </thead>
        `;

        const rowsBlocksHtml = currentPlan.carePlans.map((item, idx) => {
            const nocHtml = (item.noc || []).map(n => `<li style="margin-bottom:3px;">${n}</li>`).join('');
            const nicHtml = (item.nic || []).map(n => {
                const auto = window.getNicAutonomyInfo ? window.getNicAutonomyInfo(n) : { label: '[B] Bağımsız', rationale: 'Kanıta dayalı hemşirelik girişimi.' };
                const badgeBg = auto.label.includes('Bağımsız') ? '#dcfce7' : (auto.label.includes('İşbirliği') ? '#e0f2fe' : '#fef3c7');
                const badgeColor = auto.label.includes('Bağımsız') ? '#166534' : (auto.label.includes('İşbirliği') ? '#075985' : '#92400e');
                return `<li style="margin-bottom:4px;"><span style="background:${badgeBg};color:${badgeColor};font-weight:700;font-size:8px;padding:1px 4px;border-radius:3px;">${auto.label}</span> ${n}<div style="font-size:8.2px;color:#475569;font-style:italic;margin-top:1px;">↳ Gerekçe: ${auto.rationale}</div></li>`;
            }).join('');

            const sBefore = item.scoreBefore || '2';
            const sTarget = item.scoreTarget || '4';
            const freq = item.frequency || '4 Saatte Bir (4x1)';

            return `
                <div class="pdf-row-block" style="page-break-inside: avoid; break-inside: avoid; margin-bottom: 0;">
                    <table style="width: 100%; table-layout: fixed; border-collapse: collapse;">
                        ${colgroupHtml}
                        ${idx === 0 ? tableHeadHtml : ''}
                        <tbody>
                            <tr>
                                <td style="border:1px solid #cbd5e1;padding:6px 7px;vertical-align:top;font-size:9.3px;background:#ffffff;color:#1e293b;overflow-wrap:anywhere;">
                                    <div style="font-weight:700;color:#0f766e;margin-bottom:3px;">#${idx + 1} ${item.diagnosisTitle || ''}</div>
                                    <span style="display:inline-block;background:#f0fdfa;color:#0d9488;border:1px solid #99f6e4;font-size:8px;padding:1px 5px;border-radius:4px;">${item.category || ''}</span>
                                </td>
                                <td style="border:1px solid #cbd5e1;padding:6px 7px;vertical-align:top;font-size:9px;background:#ffffff;color:#1e293b;overflow-wrap:anywhere;">
                                    <div style="margin-bottom:5px;"><strong style="color:#0369a1;">Nedenler (Etiyoloji):</strong><br>${item.etiology || 'Belirtilmedi'}</div>
                                    <div style="border-top:1px dashed #cbd5e1;padding-top:4px;"><strong style="color:#b45309;">Belirtiler (Semptomlar):</strong><br>${item.symptoms || 'Belirtilmedi'}</div>
                                </td>
                                <td style="border:1px solid #cbd5e1;padding:6px 7px;vertical-align:top;font-size:9px;background:#ffffff;color:#1e293b;overflow-wrap:anywhere;">
                                    <ul style="margin:0 0 5px 0;padding-left:13px;">${nocHtml}</ul>
                                    <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;padding:3px 5px;font-size:8.2px;">
                                        <strong>📊 NOC Likert (1-5):</strong> Başlangıç: <strong style="color:#dc2626;">${sBefore}/5</strong> → Hedef: <strong style="color:#16a34a;">${sTarget}/5</strong>
                                    </div>
                                </td>
                                <td style="border:1px solid #cbd5e1;padding:6px 7px;vertical-align:top;font-size:8.9px;background:#ffffff;color:#1e293b;overflow-wrap:anywhere;">
                                    <div style="margin-bottom:4px;font-size:8.2px;color:#0369a1;font-weight:700;">⏱️ Uygulama Sıklığı: ${freq}</div>
                                    <ul style="margin:0;padding-left:13px;">${nicHtml}</ul>
                                </td>
                                <td style="border:1px solid #cbd5e1;padding:6px 7px;vertical-align:top;font-size:8.8px;background:#ffffff;color:#1e293b;text-align:center;overflow-wrap:anywhere;">
                                    <div style="display:inline-block;background:#dcfce7;color:#166534;font-weight:700;padding:3px 6px;border-radius:4px;margin-bottom:4px;font-size:8.3px;">${item.evaluationStatus || 'Hedefe Ulaşıldı'}</div>
                                    <div style="font-size:8px;color:#475569;text-align:left;">NOC skoru <strong>${sBefore}/5</strong> düzeyinden <strong>${sTarget}/5</strong> hedef düzeyine ulaştı.</div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            `;
        }).join('');

        const pdfContainer = document.createElement('div');
        pdfContainer.className = 'pdf-render-root';
        pdfContainer.style.width = '990px';
        pdfContainer.style.maxWidth = '990px';
        pdfContainer.style.margin = '0';
        pdfContainer.style.padding = '6px 10px';
        pdfContainer.style.boxSizing = 'border-box';
        pdfContainer.style.background = '#ffffff';
        pdfContainer.style.color = '#1e293b';
        pdfContainer.style.fontFamily = "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif";
        pdfContainer.style.fontSize = '10px';
        pdfContainer.style.lineHeight = '1.35';

        pdfContainer.innerHTML = `
            <div style="text-align: center; margin-bottom: 8px; border-bottom: 2px solid #0d9488; padding-bottom: 5px;">
                <h1 style="color: #0d9488; font-size: 16px; font-weight: 800; margin: 0 0 2px 0; letter-spacing: 0.4px; text-transform: uppercase;">
                    T.C. HEMŞİRELİK BAKIM PLANI
                </h1>
                <p style="color: #475569; font-size: 9.5px; margin: 0; font-weight: 600;">
                    Hemşirelik Rehberi - NANDA-I (2024-2026), NIC &amp; NOC Standartlarında Dijital Akademik Form
                </p>
            </div>
            ${academicBannerHtml}
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 6px; background: #f8fafc; border: 1.5px solid #0d9488;">
                <tr>
                    <td style="padding: 5px 8px; border: 1px solid #cbd5e1; font-size: 9.5px; width: 34%;"><strong>Hasta Adı Soyadı:</strong> ${pInfo.name || 'Belirtilmedi'} (${pInfo.age ? pInfo.age + ' Yaş, ' : ''}${pInfo.gender || ''})</td>
                    <td style="padding: 5px 8px; border: 1px solid #cbd5e1; font-size: 9.5px; width: 38%;"><strong>Tıbbi Tanı:</strong> ${pInfo.diagnosis || 'Belirtilmedi'}</td>
                    <td style="padding: 5px 8px; border: 1px solid #cbd5e1; font-size: 9.5px; width: 28%;"><strong>Servis / Tarih:</strong> ${pInfo.room || 'Belirtilmedi'} (${dateStr})</td>
                </tr>
                <tr>
                    <td colspan="3" style="padding: 5px 8px; border: 1px solid #cbd5e1; font-size: 9.2px;"><strong>Yaşam Bulguları (Vital):</strong> ${vitalsStr}${bmiPrintStr}</td>
                </tr>
            </table>
            <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 4px; padding: 4px 8px; margin-bottom: 6px; font-size: 8.8px; color: #334155;">
                <strong>📋 NIC Girişim Otonomi Sınıflaması:</strong>
                <span style="margin-left:6px;color:#166534;font-weight:700;">[B] Bağımsız</span> (Hemşirenin kendi kararıyla uyguladığı) •
                <span style="margin-left:6px;color:#075985;font-weight:700;">[İB] İşbirliği</span> (Multidisipliner ekip ile) •
                <span style="margin-left:6px;color:#92400e;font-weight:700;">[BD] Bağımlı</span> (Hekim istemi/order gerektiren)
            </div>
            ${(() => {
                const gEntries = Object.entries(currentPlan.gordonFSO || {}).filter(([, val]) => val && String(val).trim());
                if (!gEntries.length) return '';
                return `<div style="border:1px solid #0d9488; border-radius:5px; padding:6px 8px; margin-bottom:6px; background:#f8fafc; font-size:8.6px;">
                    <div style="font-weight:800; color:#0f766e; margin-bottom:3px;">📋 Gordon'un Fonksiyonel Sağlık Örüntüleri (FSÖ)</div>
                    <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:2px 10px;">
                        ${gEntries.map(([k, val]) => `<div><strong>${k}:</strong> ${val}</div>`).join('')}
                    </div>
                </div>`;
            })()}
            ${rowsBlocksHtml}
            <div class="pdf-keep-together" style="page-break-inside: avoid; break-inside: avoid; margin-top: 10px;">
                <table style="width: 100%; border-collapse: separate; border-spacing: 10px 0; margin-bottom: 6px;">
                    <tr>
                        <td style="width: 50%; border: 1px dashed #94a3b8; border-radius: 6px; padding: 8px 12px; background: #f8fafc; font-size: 9px; vertical-align: top;">
                            <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">👩‍⚕️ Bakımı Planlayan &amp; Uygulayan Öğrenci / Hemşire</div>
                            <div>Adı Soyadı: <strong>${acInfo.student || '....................................................'}</strong></div>
                            <div style="margin-top: 10px; color: #64748b;">Tarih: ${dateStr} &nbsp;&nbsp;|&nbsp;&nbsp; İmza: ..............................</div>
                        </td>
                        <td style="width: 50%; border: 1px dashed #94a3b8; border-radius: 6px; padding: 8px 12px; background: #f8fafc; font-size: 9px; vertical-align: top;">
                            <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">👨‍🏫 Değerlendiren Sorumlu Öğretim Elemanı / Klinik Sorumlu Hemşiresi</div>
                            <div>Adı Soyadı: <strong>${acInfo.instructor || '....................................................'}</strong></div>
                            <div style="margin-top: 10px; color: #64748b;">Değerlendirme Notu / Onay İmzası: ..............................</div>
                        </td>
                    </tr>
                </table>
                <div style="background: #ecfdf5; border: 1px solid #059669; border-radius: 5px; padding: 5px 10px; text-align: center; font-size: 8.5px; color: #064e3b;">
                    <strong>📚 Akademik Kaynakça (NANDA-I 2024-2026 &amp; NIC &amp; NOC):</strong> Herdman, T. H., Kamitsuru, S., &amp; Lopes, C. T. (2024). <em>NANDA International Nursing Diagnoses: Definitions &amp; Classification, 2024-2026</em> (13th ed.). Thieme. • Wagner, C. M., Butcher, H. K., &amp; Clarke, M. F. (2024). <em>Nursing Interventions Classification (NIC)</em> (8th ed.). Elsevier. • Moorhead, S., Swanson, E., &amp; Johnson, M. (2024). <em>Nursing Outcomes Classification (NOC)</em> (7th ed.). Elsevier.
                </div>
            </div>
        `;

        const prevScrollY = window.scrollY || window.pageYOffset || 0;
        window.scrollTo(0, 0);

        const opt = {
            margin: [7, 7, 7, 7],
            filename: filename,
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: {
                scale: 2,
                useCORS: true,
                logging: false,
                scrollX: 0,
                scrollY: 0,
                backgroundColor: '#ffffff'
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
            pagebreak: { mode: ['css'], avoid: ['.pdf-row-block', '.pdf-keep-together'] }
        };

        const restorePdfBtn = () => {
            window.scrollTo(0, prevScrollY);
            if (pdfBtn) {
                pdfBtn.disabled = false;
                pdfBtn.removeAttribute('aria-busy');
                pdfBtn.innerHTML = originalPdfBtnHtml;
            }
        };

        html2pdf().set(opt).from(pdfContainer).save().then(() => {
            restorePdfBtn();
            if (window.showToast) window.showToast(`✅ "${safeName}" Yatay A4 PDF belgesi başarıyla indirildi!`, 'success');
        }).catch(err => {
            restorePdfBtn();
            console.error('html2pdf generation error, falling back to print:', err);
            if (window.showToast) window.showToast('⚠️ Otomatik PDF oluşturulamadı, tarayıcı yazdırma/PDF penceresi açılıyor...', 'warning');
            setTimeout(() => window.print(), 350);
        });
    } else {
        if (window.showToast) window.showToast('ℹ️ Yazdırma penceresinden "PDF olarak kaydet" seçebilirsiniz.', 'info');
        window.print();
    }
};

window.printCarePlan = function () {
    window.print();
};

window.exportFullSystemBackupJSON = function () {
    const backupData = {
        app: 'Hemşirelik Rehberi',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        savedPlans: window.getSavedPlans(),
        customTemplates: JSON.parse(localStorage.getItem('nursiplan_custom_templates') || '[]'),
        calcHistory: JSON.parse(localStorage.getItem('nursiplan_calc_history') || '[]')
    };

    const jsonStr = JSON.stringify(backupData, null, 2);
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(jsonStr);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `BakimRehberim_Tam_Sistem_Yedegi_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    if (window.showToast) window.showToast('📦 Tüm sistem verileri başarıyla yedeklendi!', 'success');
};

window.importFullSystemBackupJSON = function (jsonString) {
    try {
        const parsed = JSON.parse(jsonString);
        if (parsed.savedPlans && Array.isArray(parsed.savedPlans)) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.savedPlans));
            if (parsed.customTemplates) {
                localStorage.setItem('nursiplan_custom_templates', JSON.stringify(parsed.customTemplates));
            }
            if (parsed.calcHistory) {
                localStorage.setItem('nursiplan_calc_history', JSON.stringify(parsed.calcHistory));
            }
            if (window.showToast) window.showToast('📥 Tüm sistem verileri başarıyla geri yüklendi!', 'success');
            setTimeout(() => window.location.reload(), 1000);
            return true;
        } else {
            throw new Error('Yedek dosyası geçersiz.');
        }
    } catch (e) {
        if (window.showToast) window.showToast('❌ Yedek dosyası okunamadı veya formatı uygun değil.', 'danger');
        return false;
    }
};
