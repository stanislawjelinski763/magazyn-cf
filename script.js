const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const loading = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const alertContainer = document.getElementById('alertContainer');
const passwordInput = document.getElementById('uploadPassword');

const CHUNK_SIZE = 19 * 1024 * 1024; // 19 MB (bezpieczny zapas poniżej limitu 20 MB Telegrama)
let currentCategory = 'all';

if (sessionStorage.getItem('upload_pass')) {
    passwordInput.value = sessionStorage.getItem('upload_pass');
}
passwordInput.addEventListener('input', () => {
    sessionStorage.setItem('upload_pass', passwordInput.value);
});

function showAlert(message, isError = false) {
    alertContainer.innerHTML = `<div class="alert ${isError ? 'alert-local' : 'alert-telegram'}">${message}</div>`;
}

function formatBytes(bytes) {
    if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' MB';
    return (bytes / 1024).toFixed(2) + ' KB';
}

function getFileCategory(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'images';
    if (['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(ext)) return 'videos';
    if (['mp3', 'wav', 'flac'].includes(ext)) return 'audio';
    return 'docs';
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

async function loadData() {
    try {
        const res = await fetch('/api/data');
        const data = await res.json();
        renderFiles(data.files || []);
        renderComments(data.comments || [], data.files || []);
    } catch (err) {
        document.getElementById('filesGrid').innerHTML = '<div class="empty-state">Błąd połączenia z bazą danych KV.</div>';
    }
}

function renderFiles(files) {
    const grid = document.getElementById('filesGrid');
    if (files.length === 0) {
        grid.innerHTML = '<div class="empty-state">Brak plików w chmurze.</div>';
        document.getElementById('file-count').innerText = '0';
        return;
    }

    const reversed = [...files].reverse();
    grid.innerHTML = reversed.map(file => {
        const ext = file.name.split('.').pop().toLowerCase();
        const category = getFileCategory(file.name);
        const partsCount = file.parts ? file.parts.length : 1;
        const isChunked = partsCount > 1;
        const proxyUrl = `/api/file/${encodeURIComponent(file.id)}`;

        let previewHtml = `<span style="font-size: 35px;">${isChunked ? '📦' : '📄'}</span>`;
        
        if (!isChunked) {
            if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
                previewHtml = `<a href="${proxyUrl}" target="_blank"><img src="${proxyUrl}" class="preview-thumb" alt="Miniatura" loading="lazy"></a>`;
            } else if (['mp4', 'webm', 'ogg'].includes(ext)) {
                previewHtml = `<video src="${proxyUrl}" controls class="preview-thumb"></video>`;
            } else if (['mp3', 'wav'].includes(ext)) {
                previewHtml = `<audio src="${proxyUrl}" controls style="width: 90%; height: 30px;"></audio>`;
            }
        } else {
            previewHtml = `<div style="text-align:center; color:#aaa; font-size:11px;"><span style="font-size:28px; display:block;">📦</span>Archiwum (${partsCount} części)</div>`;
        }

        const downloadButton = isChunked
            ? `<button onclick="downloadMergedFile('${escapeHtml(file.id)}', '${escapeHtml(file.name)}', ${partsCount})" class="btn-download" style="width:100%; border:none; cursor:pointer;">⬇️ Pobierz i scal (${partsCount} cz.)</button>`
            : `<a href="${proxyUrl}" download="${escapeHtml(file.name)}" class="btn-download">⬇️ Pobierz</a>`;

        return `
            <div class="file-card" data-category="${category}">
                <div class="file-body">
                    <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
                    <div class="file-size">Rozmiar: ${formatBytes(file.size)}<br>Dodano: ${escapeHtml(file.date)}</div>
                    <div class="thumb-container">${previewHtml}</div>
                </div>
                ${downloadButton}
            </div>
        `;
    }).join('');

    applyCurrentFilter();
}

async function downloadMergedFile(fileId, fileName, totalParts) {
    loading.style.display = 'flex';
    const blobs = [];

    try {
        for (let p = 0; p < totalParts; p++) {
            loadingText.innerText = `Pobieram i scalam: ${fileName} (część ${p + 1} z ${totalParts})...`;
            const res = await fetch(`/api/file/${encodeURIComponent(fileId)}?part=${p}`);
            if (!res.ok) {
                throw new Error(`Błąd pobierania części ${p + 1}`);
            }
            const chunkBlob = await res.blob();
            blobs.push(chunkBlob);
        }

        loadingText.innerText = `Zapisywanie scalonego pliku ${fileName}...`;
        const fullBlob = new Blob(blobs);
        const downloadUrl = URL.createObjectURL(fullBlob);

        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();

        setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000);
    } catch (err) {
        showAlert(`⚠️ Nie udało się pobrać pliku: ${err.message}`, true);
    } finally {
        loading.style.display = 'none';
    }
}
function renderComments(comments, files) {
    const select = document.getElementById('file_ref');
    select.innerHTML = '<option value="">-- Brak odnośnika --</option>' + 
        files.map(f => `<option value="${escapeHtml(f.name)}">${escapeHtml(f.name)}</option>`).join('');

    const list = document.getElementById('commentsList');
    if (comments.length === 0) {
        list.innerHTML = '<p style="color: #666; font-style: italic; padding: 10px;">Brak komentarzy.</p>';
        return;
    }

    const reversed = [...comments].reverse();
    list.innerHTML = reversed.map(c => `
        <div class="comment-box">
            <span class="c-meta">👤 <strong>${escapeHtml(c.author)}</strong> (${escapeHtml(c.date)})</span>
            <p class="c-text">${escapeHtml(c.text)}</p>
            ${c.file_ref ? `<span class="c-ref">📎 Dotyczy pliku: <em>${escapeHtml(c.file_ref)}</em></span>` : ''}
        </div>
    `).join('');
}

document.getElementById('commentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const author = document.getElementById('authorName').value.trim() || 'Anonim';
    const text = document.getElementById('commentText').value.trim();
    const file_ref = document.getElementById('file_ref').value;
    if (!text) return;

    await fetch('/api/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, text, file_ref })
    });

    document.getElementById('commentText').value = '';
    loadData();
});

async function uploadFilesQueue(fileList) {
    const password = passwordInput.value.trim();
    if (!password) {
        showAlert('⚠️ Wpisz hasło dostępu przed wysłaniem plików!', true);
        passwordInput.focus();
        return;
    }

    const totalFiles = fileList.length;
    if (totalFiles === 0) return;

    loading.style.display = 'flex';
    let successCount = 0;
    let lastError = '';

    for (let i = 0; i < totalFiles; i++) {
        const currentFile = fileList[i];
        const totalChunks = Math.max(1, Math.ceil(currentFile.size / CHUNK_SIZE));
        const fileUuid = crypto.randomUUID();
        let fileFailed = false;

        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
            const start = chunkIndex * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, currentFile.size);
            const chunkBlob = currentFile.slice(start, end);
            const partName = totalChunks > 1 ? `${currentFile.name}.part${chunkIndex + 1}` : currentFile.name;

            loadingText.innerText = totalChunks > 1
                ? `Plik ${i + 1}/${totalFiles}: ${currentFile.name} (wysyłam część ${chunkIndex + 1} z ${totalChunks})...`
                : `Wysyłam plik ${i + 1} z ${totalFiles}: ${currentFile.name}...`;

            const formData = new FormData();
            formData.append('file', chunkBlob, partName);
            formData.append('password', password);
            formData.append('file_uuid', fileUuid);
            formData.append('original_name', currentFile.name);
            formData.append('original_size', currentFile.size.toString());
            formData.append('chunk_index', chunkIndex.toString());
            formData.append('total_chunks', totalChunks.toString());

            try {
                const response = await fetch('/api/upload', { method: 'POST', body: formData });
                const data = await response.json();

                if (!response.ok || data.status !== 'success') {
                    lastError = data.error || 'Błąd autoryzacji lub wysyłki';
                    fileFailed = true;
                    break;
                }
            } catch (err) {
                lastError = 'Błąd sieci podczas wysyłania pliku.';
                fileFailed = true;
                break;
            }
        }

        if (!fileFailed) {
            successCount++;
        }
    }

    loading.style.display = 'none';
    fileInput.value = '';

    if (successCount > 0) {
        showAlert(`🚀 Sukces! Przesłano do chmury Telegram plików: ${successCount}.` + (lastError ? ` (Uwaga: ${lastError})` : ''), false);
        loadData();
    } else {
        showAlert(`⚠️ Nie udało się wysłać plików: ${lastError}`, true);
    }
}

fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) uploadFilesQueue(fileInput.files);
});

['dragenter', 'dragover'].forEach(ev => {
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add('dragover'); }, false);
});
['dragleave', 'drop'].forEach(ev => {
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove('dragover'); }, false);
});
dropZone.addEventListener('drop', (e) => {
    if (e.dataTransfer.files.length > 0) uploadFilesQueue(e.dataTransfer.files);
});

function filterFolder(category, clickedBtn) {
    currentCategory = category;
    document.querySelectorAll('.folder-btn').forEach(btn => btn.classList.remove('active'));
    if (clickedBtn) clickedBtn.classList.add('active');
    applyCurrentFilter();
}

function applyCurrentFilter() {
    const cards = document.querySelectorAll('.file-card');
    let visibleCount = 0;
    cards.forEach(card => {
        if (currentCategory === 'all' || card.getAttribute('data-category') === currentCategory) {
            card.style.display = 'flex';
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });
    document.getElementById('file-count').innerText = visibleCount;
}

loadData();
