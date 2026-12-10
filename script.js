const welcomeScreen = document.getElementById('welcomeScreen');
const mainApp = document.getElementById('mainApp');
const uploadSection = document.getElementById('uploadSection');
const modeBadge = document.getElementById('modeBadge');
const switchModeBtn = document.getElementById('switchModeBtn');
const riskZone = document.getElementById('riskZone');
const loginForm = document.getElementById('loginForm');
const loginPasswordInput = document.getElementById('loginPasswordInput');
const loginErrorMsg = document.getElementById('loginErrorMsg');
const guestBtn = document.getElementById('guestBtn');
const deleteAllForm = document.getElementById('deleteAllForm');
const deleteAllPassword = document.getElementById('deleteAllPassword');
const deleteAllButton = document.getElementById('deleteAllButton');
const deleteAllMessage = document.getElementById('deleteAllMessage');

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const chooseFilesButton = document.getElementById('chooseFilesButton');
const dropZoneTitle = document.getElementById('dropZoneTitle');
const currentFolderPathLabel = document.getElementById('currentFolderPath');
const userFoldersList = document.getElementById('userFoldersList');
const createFolderButton = document.getElementById('createFolderButton');
const filesGrid = document.getElementById('filesGrid');
const folderDeleteDialog = document.getElementById('folderDeleteDialog');
const folderDeleteForm = document.getElementById('folderDeleteForm');
const folderDeletePrompt = document.getElementById('folderDeletePrompt');
const folderDeletePasswordField = document.getElementById('folderDeletePasswordField');
const folderDeletePassword = document.getElementById('folderDeletePassword');
const folderDeleteMessage = document.getElementById('folderDeleteMessage');
const confirmFolderDeleteButton = document.getElementById('confirmFolderDeleteButton');
const cancelFolderDeleteButton = document.getElementById('cancelFolderDeleteButton');
const loading = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const uploadProgressWrapper = document.getElementById('uploadProgressWrapper');
const uploadProgressFill = document.getElementById('uploadProgressFill');
const uploadProgressPercent = document.getElementById('uploadProgressPercent');
const alertContainer = document.getElementById('alertContainer');

const CHUNK_SIZE = 19 * 1024 * 1024;
let currentCategory = 'all';
let currentFolderPath = '';
let storedFiles = [];
let availableFolders = [];
let pendingFolderDelete = '';
let pendingFolderHasFiles = false;

// Zarządzanie trybem (admin / gość)
function enterApp(mode) {
    welcomeScreen.style.display = 'none';
    mainApp.style.display = 'block';

    if (mode === 'admin') {
        uploadSection.style.display = 'block';
        riskZone.style.display = 'block';
        createFolderButton.style.display = 'block';
        modeBadge.innerText = '🔓 Tryb: Administrator';
        switchModeBtn.innerText = '🚪 Wyloguj się';
    } else {
        uploadSection.style.display = 'none';
        riskZone.style.display = 'none';
        createFolderButton.style.display = 'none';
        modeBadge.innerText = '👁️ Tryb: Gość';
        switchModeBtn.innerText = '🔑 Zaloguj się';
    }

    loadData();
}

// Sprawdzamy, czy użytkownik wybrał już tryb w tej sesji
const savedMode = sessionStorage.getItem('magazyn_mode');
const savedPass = sessionStorage.getItem('upload_pass');
if (savedMode === 'admin' && savedPass) {
    enterApp('admin');
} else if (savedMode === 'guest') {
    enterApp('guest');
}

// Obsługa przycisku "Przeglądaj jako gość"
guestBtn.addEventListener('click', () => {
    sessionStorage.removeItem('upload_pass');
    sessionStorage.setItem('magazyn_mode', 'guest');
    enterApp('guest');
});

// Obsługa formularza logowania
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = loginPasswordInput.value.trim();
    if (!password) return;

    loginErrorMsg.innerText = 'Sprawdzam hasło...';

    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });
        const data = await res.json();

        if (res.ok && data.status === 'success') {
            loginErrorMsg.innerText = '';
            sessionStorage.setItem('upload_pass', password);
            sessionStorage.setItem('magazyn_mode', 'admin');
            enterApp('admin');
        } else {
            loginErrorMsg.innerText = data.error || 'Nieprawidłowe hasło!';
        }
    } catch (err) {
        loginErrorMsg.innerText = 'Błąd połączenia z serwerem.';
    }
});

// Przycisk przełączania trybu / wylogowania w nagłówku
switchModeBtn.addEventListener('click', () => {
    sessionStorage.removeItem('upload_pass');
    sessionStorage.removeItem('magazyn_mode');
    deleteAllPassword.value = '';
    deleteAllMessage.innerText = '';
    loginPasswordInput.value = '';
    loginErrorMsg.innerText = '';
    mainApp.style.display = 'none';
    welcomeScreen.style.display = 'flex';
});

deleteAllForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    deleteAllMessage.innerText = '';

    if (sessionStorage.getItem('magazyn_mode') !== 'admin') {
        deleteAllMessage.innerText = 'Brak uprawnień administratora.';
        return;
    }

    const password = deleteAllPassword.value.trim();
    if (!password) return;

    if (!confirm('Czy na pewno chcesz trwale usunąć WSZYSTKIE pliki? Tej operacji nie można cofnąć.')) {
        return;
    }

    deleteAllButton.disabled = true;
    deleteAllButton.innerText = 'Usuwanie...';
    try {
        const res = await fetch('/api/delete-all', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });
        const data = await res.json();

        if (!res.ok || data.status !== 'success') {
            deleteAllMessage.innerText = data.error || 'Nie udało się usunąć plików.';
            return;
        }

        deleteAllPassword.value = '';
        deleteAllMessage.innerText = `Usunięto ${data.deletedCount} plików.`;
        await loadData();
    } catch (err) {
        deleteAllMessage.innerText = 'Błąd połączenia podczas usuwania plików.';
    } finally {
        deleteAllButton.disabled = false;
        deleteAllButton.innerText = '🗑️ Usuń wszystkie pliki';
    }
});

createFolderButton.addEventListener('click', async () => {
    const name = prompt('Podaj nazwę nowego folderu:');
    if (name === null) return;

    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        showAlert('⚠️ Zaloguj się ponownie jako administrator.', true);
        return;
    }

    createFolderButton.disabled = true;
    try {
        const res = await fetch('/api/folders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, parentPath: currentFolderPath, password })
        });
        const data = await res.json();

        if (!res.ok || data.status !== 'success') {
            showAlert(`⚠️ Nie udało się utworzyć folderu: ${data.error || 'błąd serwera'}`, true);
            return;
        }

        currentFolderPath = data.path;
        currentCategory = 'all';
        document.querySelectorAll('.category-filter-btn').forEach(button => button.classList.remove('active'));
        document.querySelector('.category-filter-btn[data-category="all"]')?.classList.add('active');
        await loadData();
    } catch (err) {
        showAlert('⚠️ Błąd połączenia podczas tworzenia folderu.', true);
    } finally {
        createFolderButton.disabled = false;
    }
});

userFoldersList.addEventListener('click', (event) => {
    const button = event.target.closest('.user-folder-btn');
    if (!button) return;

    currentFolderPath = decodeURIComponent(button.dataset.folderPath || '');
    renderFolderList();
    renderFiles(storedFiles);
});

chooseFilesButton.addEventListener('click', () => fileInput.click());

filesGrid.addEventListener('click', (event) => {
    const openButton = event.target.closest('.folder-open-button');
    if (openButton) {
        currentFolderPath = decodeURIComponent(openButton.dataset.folderTarget);
        currentCategory = 'all';
        document.querySelectorAll('.category-filter-btn').forEach(button => button.classList.remove('active'));
        document.querySelector('.category-filter-btn[data-category="all"]')?.classList.add('active');
        renderFolderList();
        renderFiles(storedFiles);
        return;
    }

    const deleteButton = event.target.closest('.folder-delete-button');
    if (deleteButton) {
        openFolderDeleteDialog(decodeURIComponent(deleteButton.dataset.folderPath));
    }
});

cancelFolderDeleteButton.addEventListener('click', closeFolderDeleteDialog);

folderDeleteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    folderDeleteMessage.innerText = '';

    const password = pendingFolderHasFiles
        ? folderDeletePassword.value.trim()
        : sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        pendingFolderHasFiles = true;
        folderDeletePasswordField.hidden = false;
        folderDeletePassword.required = true;
        folderDeletePassword.focus();
        folderDeleteMessage.innerText = 'Wpisz hasło administratora.';
        return;
    }

    confirmFolderDeleteButton.disabled = true;
    try {
        const res = await fetch('/api/delete-folder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                path: pendingFolderDelete,
                password,
                ...(pendingFolderHasFiles ? { confirmPassword: password } : {})
            })
        });
        const data = await res.json();

        if (!res.ok || data.status !== 'success') {
            folderDeleteMessage.innerText = data.error || 'Nie udało się usunąć folderu.';
            if (res.status === 401 && !pendingFolderHasFiles) {
                pendingFolderHasFiles = true;
                folderDeletePasswordField.hidden = false;
                folderDeletePassword.required = true;
                folderDeletePassword.value = '';
                folderDeletePassword.focus();
            }
            return;
        }

        closeFolderDeleteDialog();
        showAlert(`🗑️ Usunięto folder oraz ${formatFileCount(data.deletedCount)}.`, false);
        await loadData();
    } catch (err) {
        folderDeleteMessage.innerText = 'Błąd połączenia podczas usuwania folderu.';
    } finally {
        confirmFolderDeleteButton.disabled = false;
    }
});

function showAlert(message, isError = false) {
    alertContainer.innerHTML = `<div class="alert ${isError ? 'alert-local' : 'alert-telegram'}">${message}</div>`;
}

function formatBytes(bytes) {
    if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + ' GB';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' MB';
    return (bytes / 1024).toFixed(2) + ' KB';
}

function formatFileCount(count) {
    const lastDigit = count % 10;
    const lastTwoDigits = count % 100;
    const unit = count === 1
        ? 'plik'
        : lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)
            ? 'pliki'
            : 'plików';
    return `${count} ${unit}`;
}

function getFileCategory(filename) {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'images';
    if (['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(ext)) return 'videos';
    if (['mp3', 'wav', 'flac'].includes(ext)) return 'audio';
    if (ext === 'torrent') return 'torrents';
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
        storedFiles = Array.isArray(data.files) ? data.files : [];
        availableFolders = Array.isArray(data.folders) ? data.folders : [];
        renderFolderList();
        renderFiles(storedFiles);
        renderComments(data.comments || [], storedFiles);
    } catch (err) {
        document.getElementById('filesGrid').innerHTML = '<div class="empty-state">Błąd połączenia z bazą danych KV.</div>';
    }
}

function updateFolderContext() {
    const folderName = currentFolderPath.split('/').pop() || 'folder główny';
    currentFolderPathLabel.innerText = currentFolderPath
        ? `Lokalizacja: ${currentFolderPath}`
        : 'Lokalizacja: folder główny';
    dropZoneTitle.innerText = currentFolderPath
        ? `Upuść lub przeciągnij pliki do folderu „${folderName}”`
        : 'Upuść lub przeciągnij pliki tutaj';
}

function countFilesInFolder(folderPath) {
    const prefix = `${folderPath}/`;
    return storedFiles.filter(file => {
        const fileFolderPath = file.folder_path || '';
        return fileFolderPath === folderPath || fileFolderPath.startsWith(prefix);
    }).length;
}

function openFolderDeleteDialog(folderPath) {
    pendingFolderDelete = folderPath;
    pendingFolderHasFiles = countFilesInFolder(folderPath) > 0;
    const fileCount = countFilesInFolder(folderPath);
    folderDeletePrompt.innerText = pendingFolderHasFiles
        ? `Folder „${folderPath}” zawiera ${formatFileCount(fileCount)} (także w podfolderach). Usunięcie jest trwałe.`
        : `Folder „${folderPath}” nie zawiera plików. Usunąć folder wraz z jego podfolderami?`;
    folderDeletePasswordField.hidden = !pendingFolderHasFiles;
    folderDeletePassword.required = pendingFolderHasFiles;
    folderDeletePassword.value = '';
    folderDeleteMessage.innerText = '';
    folderDeleteDialog.hidden = false;

    if (pendingFolderHasFiles) folderDeletePassword.focus();
    else confirmFolderDeleteButton.focus();
}

function closeFolderDeleteDialog() {
    folderDeleteDialog.hidden = true;
    folderDeletePassword.value = '';
    folderDeleteMessage.innerText = '';
    pendingFolderDelete = '';
    pendingFolderHasFiles = false;
}

function renderFolderList() {
    const folders = [...new Set(availableFolders)].sort((a, b) => a.localeCompare(b, 'pl'));
    const folderButtons = [
        `<button type="button" class="user-folder-btn${currentFolderPath ? '' : ' active'}" data-folder-path="">📂 Folder główny</button>`,
        ...folders.map(path => {
            const depth = path.split('/').length - 1;
            const name = path.split('/').pop();
            const activeClass = path === currentFolderPath ? ' active' : '';
            return `<button type="button" class="user-folder-btn${activeClass}" data-folder-path="${encodeURIComponent(path)}" style="padding-left: ${12 + depth * 14}px;">📁 ${escapeHtml(name)}</button>`;
        })
    ];
    userFoldersList.innerHTML = folderButtons.join('');
    updateFolderContext();
}

function renderFiles(files) {
    const currentEncodedPath = encodeURIComponent(currentFolderPath);
    const childFolders = [...new Set(availableFolders)]
        .filter(path => {
            const parentPath = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
            return parentPath === currentFolderPath;
        })
        .sort((a, b) => a.localeCompare(b, 'pl'));
    const isAdmin = sessionStorage.getItem('magazyn_mode') === 'admin';
    const folderCards = childFolders.map(folderPath => {
        const folderName = folderPath.split('/').pop();
        const folderLocation = currentFolderPath
            ? `${currentFolderPath}/${folderName}`
            : `Folder główny/${folderName}`;
        const folderFileCount = countFilesInFolder(folderPath);
        const folderDeleteButton = isAdmin
            ? `<button type="button" class="btn-delete folder-delete-button" data-folder-path="${encodeURIComponent(folderPath)}" title="Usuń folder i jego zawartość">🗑️</button>`
            : '';

        return `
            <div class="file-card folder-card" data-category="folders" data-folder-path="${currentEncodedPath}">
                <div class="file-body folder-card-body">
                    <button type="button" class="folder-open-button" data-folder-target="${encodeURIComponent(folderPath)}">
                        <span class="folder-card-icon">📁</span>
                        <span class="file-name">${escapeHtml(folderName)}</span>
                    </button>
                    <div class="file-location">${escapeHtml(folderLocation)}</div>
                    <div class="file-size">${formatFileCount(folderFileCount)}</div>
                </div>
                ${folderDeleteButton}
            </div>
        `;
    }).join('');
    const reversed = [...files].reverse();
    const fileCards = reversed.map(file => {
        const ext = file.name.split('.').pop().toLowerCase();
        const category = getFileCategory(file.name);
        const fileFolderPath = file.folder_path || '';
        const fileLocation = fileFolderPath ? `${fileFolderPath}/${file.name}` : `Folder główny/${file.name}`;
        const partsCount = file.parts ? file.parts.length : 1;
        const isChunked = partsCount > 1;
        const proxyUrl = `/api/file/${encodeURIComponent(file.id)}`;

        let previewHtml = `<span style="font-size: 35px;">${isChunked ? '📦' : '📄'}</span>`;
        
        if (!isChunked) {
            if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
                previewHtml = `<a href="${proxyUrl}" target="_blank"><img src="${proxyUrl}" class="preview-thumb" alt="Miniatura" loading="lazy"></a>`;
            } else if (['mp4', 'webm', 'ogg', 'mov'].includes(ext)) {
                previewHtml = `<video src="${proxyUrl}" controls playsinline preload="metadata" class="preview-thumb"></video>`;
            } else if (['mp3', 'wav'].includes(ext)) {
                previewHtml = `<audio src="${proxyUrl}" controls style="width: 90%; height: 30px;"></audio>`;
            }
        } else {
            previewHtml = `<div style="text-align:center; color:#aaa; font-size:11px;"><span style="font-size:28px; display:block;">📦</span>Archiwum (${partsCount} części)</div>`;
        }
        if (category === 'torrents') {
            previewHtml = '<div class="torrent-preview">🧲<br>Plik torrent</div>';
        }

        const downloadButton = isChunked
            ? `<button onclick="downloadMergedFile('${escapeHtml(file.id)}', '${escapeHtml(file.name)}', ${partsCount})" class="btn-download" style="width:100%; border:none; cursor:pointer;">⬇️ Pobierz i scal (${partsCount} cz.)</button>`
            : `<a href="${proxyUrl}" download="${escapeHtml(file.name)}" class="btn-download">⬇️ Pobierz</a>`;
        const isAdmin = sessionStorage.getItem('magazyn_mode') === 'admin';
        const deleteButton = isAdmin
            ? `<button onclick="deleteFile('${escapeHtml(file.id)}', '${escapeHtml(file.name)}')" class="btn-delete" title="Usuń plik">🗑️</button>`
            : '';

        return `
             <div class="file-card" data-category="${category}" data-folder-path="${encodeURIComponent(fileFolderPath)}">
                <div class="file-body">
                    <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
                    <div class="file-location" title="${escapeHtml(fileLocation)}">${escapeHtml(fileLocation)}</div>
                    <div class="file-size">Rozmiar: ${formatBytes(file.size)}<br>Dodano: ${escapeHtml(file.date)}</div>
                    <div class="thumb-container">${previewHtml}</div>
                </div>
                <div class="card-actions">
                    ${downloadButton}
                </div>
                ${deleteButton}
            </div>
        `;
    }).join('');
    filesGrid.innerHTML = folderCards + fileCards;

    applyCurrentFilter();
}
async function downloadMergedFile(fileId, fileName, totalParts) {
    uploadProgressWrapper.style.display = 'none';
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

// Wysyłanie pojedynczego kawałka przez XMLHttpRequest (dla paska postępu 0-100%)
function uploadChunkWithProgress(formData, onProgress) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/upload', true);

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable && typeof onProgress === 'function') {
                onProgress(e.loaded, e.total);
            }
        };

        xhr.onload = () => {
            try {
                const data = JSON.parse(xhr.responseText);
                resolve({ ok: xhr.status >= 200 && xhr.status < 300, data });
            } catch (err) {
                reject(new Error('Nieprawidłowa odpowiedź serwera'));
            }
        };

        xhr.onerror = () => reject(new Error('Błąd sieci podczas wysyłania pliku.'));
        xhr.send(formData);
    });
}

async function uploadFilesQueue(fileList) {
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        showAlert('⚠️ Sesja wygasła — zaloguj się ponownie!', true);
        return;
    }

    const totalFiles = fileList.length;
    if (totalFiles === 0) return;
    const folderPath = currentFolderPath;

    loading.style.display = 'flex';
    uploadProgressWrapper.style.display = 'block';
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
                ? `Plik ${i + 1}/${totalFiles}: ${currentFile.name} (część ${chunkIndex + 1} z ${totalChunks})...`
                : `Wysyłam plik ${i + 1} z ${totalFiles}: ${currentFile.name}...`;

            uploadProgressFill.style.width = '0%';
            uploadProgressPercent.innerText = '0%';

            const formData = new FormData();
            formData.append('file', chunkBlob, partName);
            formData.append('password', password);
            formData.append('file_uuid', fileUuid);
            formData.append('original_name', currentFile.name);
            formData.append('original_size', currentFile.size.toString());
            formData.append('chunk_index', chunkIndex.toString());
            formData.append('total_chunks', totalChunks.toString());
            formData.append('folder_path', folderPath);

            try {
                const { ok, data } = await uploadChunkWithProgress(formData, (loaded, total) => {
                    const percent = Math.round((loaded / total) * 100);
                    uploadProgressFill.style.width = percent + '%';
                    uploadProgressPercent.innerText = percent === 100
                        ? '100% (zapisywanie w chmurze Telegram...)'
                        : `${percent}% (${formatBytes(loaded)} / ${formatBytes(total)})`;
                });

                if (!ok || data.status !== 'success') {
                    lastError = data.error || 'Błąd autoryzacji lub wysyłki';
                    fileFailed = true;
                    break;
                }
            } catch (err) {
                lastError = err.message || 'Błąd sieci podczas wysyłania pliku.';
                fileFailed = true;
                break;
            }
        }

        if (!fileFailed) {
            successCount++;
        }
    }

    loading.style.display = 'none';
    uploadProgressWrapper.style.display = 'none';
    fileInput.value = '';

    if (successCount > 0) {
        showAlert(`🚀 Sukces! Przesłano do chmury Telegram plików: ${successCount}.` + (lastError ? ` (Uwaga: ${lastError})` : ''), false);
        loadData();
    } else {
        showAlert(`⚠️ Nie udało się wysłać plików: ${lastError}`, true);
    }
}

fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) uploadFilesQueue(Array.from(fileInput.files));
});

['dragenter', 'dragover'].forEach(ev => {
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add('dragover'); }, false);
});
['dragleave', 'drop'].forEach(ev => {
    dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove('dragover'); }, false);
});
dropZone.addEventListener('drop', (e) => {
    if (e.dataTransfer.files.length > 0) uploadFilesQueue(Array.from(e.dataTransfer.files));
});

function filterFolder(category, clickedBtn) {
    currentCategory = category;
    document.querySelectorAll('.category-filter-btn').forEach(btn => btn.classList.remove('active'));
    if (clickedBtn) clickedBtn.classList.add('active');
    applyCurrentFilter();
}

function applyCurrentFilter() {
    const grid = document.getElementById('filesGrid');
    const cards = document.querySelectorAll('.file-card');
    const currentEncodedPath = encodeURIComponent(currentFolderPath);
    let visibleCount = 0;
    cards.forEach(card => {
        const inFolder = card.dataset.folderPath === currentEncodedPath;
        const inCategory = currentCategory === 'all' || card.dataset.category === currentCategory;
        if (inFolder && inCategory) {
            card.style.display = 'flex';
            if (!card.classList.contains('folder-card')) visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });

    let emptyState = grid.querySelector('.empty-state');
    if (visibleCount === 0) {
        if (!emptyState) {
            emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            grid.appendChild(emptyState);
        }
        emptyState.innerText = currentCategory === 'all'
            ? 'W tym folderze nie ma jeszcze plików.'
            : 'Brak plików w tym folderze dla wybranego filtra.';
    } else {
        emptyState?.remove();
    }
    document.getElementById('file-count').innerText = visibleCount;
}
async function deleteFile(fileId, fileName) {
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        showAlert('⚠️ Brak uprawnień — zaloguj się jako administrator!', true);
        return;
    }

    if (!confirm(`Czy na pewno chcesz trwale usunąć plik:\n"${fileName}"?`)) {
        return;
    }

    try {
        const res = await fetch('/api/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: fileId, password })
        });
        const data = await res.json();

        if (res.ok && data.status === 'success') {
            showAlert(`🗑️ Usunięto plik: ${fileName}`, false);
            loadData();
        } else {
            showAlert(`⚠️ Błąd usuwania: ${data.error}`, true);
        }
    } catch (err) {
        showAlert('⚠️ Błąd połączenia podczas usuwania pliku.', true);
    }
}
