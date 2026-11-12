/**
 * Hemşirelik Bakım Rehberim - LocalStorage & Export Utilities
 */

const STORAGE_KEY = 'bakimrehberim_saved_plans';

window.getSavedPlans = function() {
    try {
        let data = localStorage.getItem(STORAGE_KEY);
        if (!data) data = localStorage.getItem('nursiplan_saved_plans');
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.error('Saved plans read error:', e);
        return [];
    }
};

window.savePlanToStorage = function(planObject) {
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

window.deletePlanFromStorage = function(planId) {
    let plans = window.getSavedPlans();
    plans = plans.filter(p => p.id !== planId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    return plans;
};

window.generatePlanFormattedText = function(planObject) {
    const academic = planObject.academicInfo || {};
    let text = `====================================================\n`;
    text += `       HEMŞİRELİK BAKIM PLANI - HEMŞİRELİK BAKIM REHBERİM\n`;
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
window.showToast = function(message, type = 'success') {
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

window.copyPlanToClipboard = function(planObject) {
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

window.fallbackCopyText = function(text) {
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

window.exportPlanAsText = function(planObject) {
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

window.exportPlanAsJSON = function(planObject) {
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

window.importPlanFromJSON = function(jsonString) {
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

window.exportPlanAsWord = function(planObject) {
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
        <p class="sub">Hemşirelik Bakım Rehberim - NANDA-I, NIC & NOC Klinik Karar Destek Formu</p>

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
                <td colspan="2"><strong>Yaşam Bulguları:</strong> Ateş: ${vitals.ates || '-'}°C | SpO2: %${vitals.spo2 || '-'} | Tansiyon: ${vitals.tansiyonSystolic || '-'}/${vitals.tansiyonDiastolic || '-'} mmHg | Nabız: ${vitals.nabiz || '-'}/dk | Solunum: ${vitals.solunum || '-'}/dk | Ağrı Skoru: ${vitals.agri || '0'}/10</td>
            </tr>
        </table>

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

window.exportPlanAsPDF = function(planObject) {
    const p = planObject || (window.carePlanBuilder ? window.carePlanBuilder.currentPlan : {});
    const info = p.patientInfo || {};
    const safeName = (info.name || 'Hasta').replace(/[/\\?%*:|"<>]/g, '_').trim() || 'Hasta';
    const filename = `Bakim_Plani_${safeName}.pdf`;

    if (window.showToast) window.showToast('⏳ Renkli PDF belgesi hazırlanıyor, lütfen bekleyin...', 'info');

    // Check if html2pdf is available
    if (typeof html2pdf !== 'undefined') {
        let tableContainer = document.getElementById('care-plan-table-container');
        if (!tableContainer || !tableContainer.innerHTML.trim()) {
            if (typeof renderCarePlanPreviewTable === 'function') {
                renderCarePlanPreviewTable();
                tableContainer = document.getElementById('care-plan-table-container');
            }
        }

        if (!tableContainer || !tableContainer.innerHTML.trim()) {
            if (window.showToast) window.showToast('⚠️ İndirilecek bakım planı verisi bulunamadı. Lütfen önce plan oluşturun.', 'warning');
            return;
        }

        // Build clean dedicated container for PDF generation (fits A4 landscape 281mm printable width = 1020px safely)
        const pdfBtn = document.getElementById('export-pdf-btn');
        const originalPdfBtnHtml = pdfBtn ? pdfBtn.innerHTML : '';
        if (pdfBtn) {
            pdfBtn.disabled = true;
            pdfBtn.setAttribute('aria-busy', 'true');
            pdfBtn.innerHTML = '⏳ PDF Hazırlanıyor...';
        }

        const pdfContainer = document.createElement('div');
        pdfContainer.className = 'pdf-render-root';
        pdfContainer.style.width = '1020px';
        pdfContainer.style.maxWidth = '1020px';
        pdfContainer.style.boxSizing = 'border-box';
        pdfContainer.style.padding = '18px 20px';
        pdfContainer.style.background = '#ffffff';
        pdfContainer.style.color = '#1e293b';
        pdfContainer.style.fontFamily = "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif";
        pdfContainer.style.fontSize = '11px';
        pdfContainer.style.lineHeight = '1.42';

        pdfContainer.innerHTML = `
            <style>
                .pdf-render-root * { box-sizing: border-box; }
                .pdf-render-root .plan-table-wrapper { overflow: visible !important; width: 100% !important; max-width: 100% !important; border: none !important; margin: 0 !important; }
                .pdf-render-root table.plan-table { width: 100% !important; min-width: 0 !important; max-width: 100% !important; table-layout: fixed !important; border-collapse: collapse !important; margin-bottom: 14px !important; }
                .pdf-render-root table.plan-table thead { display: table-header-group !important; }
                .pdf-render-root table.plan-table tr { page-break-inside: avoid !important; break-inside: avoid !important; }
                .pdf-render-root table.plan-table th,
                .pdf-render-root table.plan-table td { overflow-wrap: anywhere !important; word-break: break-word !important; white-space: normal !important; }
                .pdf-render-root .table-bullet-list { padding-left: 14px; margin: 4px 0; }
                .pdf-render-root .table-bullet-list li { margin-bottom: 5px; overflow-wrap: anywhere !important; }
                .pdf-render-root .badge, .pdf-render-root .nic-autonomy-badge { white-space: normal !important; max-width: 100% !important; display: inline-block !important; }
            </style>
            <div style="text-align: center; margin-bottom: 14px; border-bottom: 2.5px solid #0d9488; padding-bottom: 8px;">
                <h1 style="color: #0d9488; font-size: 18px; font-weight: 800; margin: 0 0 3px 0; letter-spacing: 0.5px; text-transform: uppercase;">
                    T.C. HEMŞİRELİK BAKIM PLANI
                </h1>
                <p style="color: #64748b; font-size: 10.5px; margin: 0; font-weight: 600;">
                    Hemşirelik Bakım Rehberim - NANDA-I (2024-2026), NIC & NOC Standartlarında Dijital Akademik Form
                </p>
            </div>
            ${tableContainer.innerHTML}
        `;

        // Apply clean styling for print tables & badges in the clone
        const pdfColWidths = ['20%', '20%', '21%', '29%', '10%'];
        pdfContainer.querySelectorAll('table.plan-table thead th').forEach((th, idx) => {
            th.style.width = pdfColWidths[idx] || 'auto';
            th.style.backgroundColor = '#0d9488';
            th.style.color = '#ffffff';
            th.style.fontWeight = '700';
            th.style.fontSize = '10.5px';
            th.style.padding = '7px 8px';
            th.style.border = '1px solid #0f766e';
            th.style.textAlign = 'center';
        });

        pdfContainer.querySelectorAll('table.plan-table td').forEach(td => {
            td.style.backgroundColor = '#ffffff';
            td.style.color = '#1e293b';
            td.style.fontSize = '9.8px';
            td.style.padding = '7px 8px';
            td.style.border = '1px solid #cbd5e1';
            td.style.verticalAlign = 'top';
        });

        pdfContainer.querySelectorAll('.patient-print-summary').forEach(s => {
            s.style.backgroundColor = '#f8fafc';
            s.style.border = '1.5px solid #0d9488';
            s.style.borderRadius = '8px';
            s.style.padding = '12px 16px';
            s.style.marginBottom = '14px';
            s.style.color = '#1e293b';
            s.style.display = 'grid';
            s.style.gridTemplateColumns = 'repeat(2, 1fr)';
            s.style.gap = '8px';
        });

        pdfContainer.querySelectorAll('.autonomy-legend-box').forEach(l => {
            l.style.backgroundColor = '#f1f5f9';
            l.style.border = '1px solid #cbd5e1';
            l.style.borderRadius = '6px';
            l.style.padding = '8px 12px';
            l.style.marginBottom = '14px';
            l.style.fontSize = '10px';
            l.style.color = '#334155';
            l.style.display = 'flex';
            l.style.gap = '10px';
            l.style.alignItems = 'center';
            l.style.flexWrap = 'wrap';
        });

        pdfContainer.querySelectorAll('.academic-signature-block').forEach(sig => {
            sig.style.display = 'flex';
            sig.style.justifyContent = 'space-between';
            sig.style.gap = '20px';
            sig.style.marginTop = '18px';
            sig.style.marginBottom = '14px';
            sig.style.pageBreakInside = 'avoid';
        });

        pdfContainer.querySelectorAll('.signature-box').forEach(sb => {
            sb.style.flex = '1';
            sb.style.border = '1px dashed #94a3b8';
            sb.style.borderRadius = '6px';
            sb.style.padding = '10px 14px';
            sb.style.backgroundColor = '#f8fafc';
        });

        pdfContainer.querySelectorAll('.academic-citation-box').forEach(c => {
            c.style.pageBreakInside = 'avoid';
            c.style.backgroundColor = '#ecfdf5';
            c.style.border = '1.5px solid #059669';
            c.style.borderRadius = '6px';
            c.style.padding = '8px 12px';
            c.style.marginTop = '14px';
            c.style.textAlign = 'center';
        });

        // Remove non-printable buttons from the clone
        pdfContainer.querySelectorAll('.no-print, button, input').forEach(el => el.remove());

        const opt = {
            margin: [8, 8, 8, 8],
            filename: filename,
            image: { type: 'jpeg', quality: 0.96 },
            html2canvas: {
                scale: 2,
                width: 1020,
                windowWidth: 1020,
                useCORS: true,
                logging: false,
                letterRendering: true,
                backgroundColor: '#ffffff'
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'], avoid: ['tr', '.signature-box', '.academic-signature-block', '.academic-citation-box'] }
        };

        const restorePdfBtn = () => {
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

window.printCarePlan = function() {
    window.print();
};

window.exportFullSystemBackupJSON = function() {
    const backupData = {
        app: 'Hemşirelik Bakım Rehberim',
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

window.importFullSystemBackupJSON = function(jsonString) {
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
