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
const manageSharesButton = document.getElementById('manageSharesButton');
const activeSharesPanel = document.getElementById('activeSharesPanel');
const activeSharesList = document.getElementById('activeSharesList');
const commentFilterLabel = document.getElementById('commentFilterLabel');
const clearCommentFilterButton = document.getElementById('clearCommentFilter');
const filesGrid = document.getElementById('filesGrid');
const folderDeleteDialog = document.getElementById('folderDeleteDialog');
const folderDeleteForm = document.getElementById('folderDeleteForm');
const folderDeletePrompt = document.getElementById('folderDeletePrompt');
const folderDeletePasswordField = document.getElementById('folderDeletePasswordField');
const folderDeletePassword = document.getElementById('folderDeletePassword');
const folderDeleteMessage = document.getElementById('folderDeleteMessage');
const confirmFolderDeleteButton = document.getElementById('confirmFolderDeleteButton');
const cancelFolderDeleteButton = document.getElementById('cancelFolderDeleteButton');
const fileSearchInput = document.getElementById('fileSearchInput');
const fileSortSelect = document.getElementById('fileSortSelect');
const gridViewButton = document.getElementById('gridViewButton');
const listViewButton = document.getElementById('listViewButton');
const downloadFolderZipButton = document.getElementById('downloadFolderZipButton');
const folderZipProgress = document.getElementById('folderZipProgress');
const bulkActions = document.getElementById('bulkActions');
const bulkSelectedCount = document.getElementById('bulkSelectedCount');
const bulkTargetFolder = document.getElementById('bulkTargetFolder');
const bulkMoveButton = document.getElementById('bulkMoveButton');
const bulkPrivateOnlyAdmins = document.getElementById('bulkPrivateOnlyAdmins');
const bulkPrivacyButton = document.getElementById('bulkPrivacyButton');
const bulkDeleteButton = document.getElementById('bulkDeleteButton');
const bulkClearButton = document.getElementById('bulkClearButton');
const privateUploadInput = document.getElementById('privateUploadInput');
const storageText = document.getElementById('storageText');
const lightboxOverlay = document.getElementById('lightboxOverlay');
const lightboxLoader = document.getElementById('lightboxLoader');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxPrev = document.getElementById('lightboxPrev');
const lightboxNext = document.getElementById('lightboxNext');
const lightboxOpenNewButton = document.getElementById('lightboxOpenNew');
const textPreviewOverlay = document.getElementById('textPreviewOverlay');
const textPreviewTitle = document.getElementById('textPreviewTitle');
const textPreviewToolbar = document.getElementById('textPreviewToolbar');
const textPreviewBody = document.getElementById('textPreviewBody');
const textPreviewClose = document.getElementById('textPreviewClose');
const textPreviewOpenNewButton = document.getElementById('textPreviewOpenNew');
const fileEditDialog = document.getElementById('fileEditDialog');
const fileEditForm = document.getElementById('fileEditForm');
const fileEditName = document.getElementById('fileEditName');
const fileEditDescription = document.getElementById('fileEditDescription');
const fileEditFolder = document.getElementById('fileEditFolder');
const fileEditMessage = document.getElementById('fileEditMessage');
const fileEditCancel = document.getElementById('fileEditCancel');
const fileEditSubmit = document.getElementById('fileEditSubmit');
const privateMediaOverlay = document.getElementById('privateMediaOverlay');
const privateMediaClose = document.getElementById('privateMediaClose');
const privateMediaOpenNewButton = document.getElementById('privateMediaOpenNew');
const privateVideo = document.getElementById('privateVideo');
const privateAudio = document.getElementById('privateAudio');
const privateMediaError = document.getElementById('privateMediaError');
const shareDialog = document.getElementById('shareDialog');
const shareFileName = document.getElementById('shareFileName');
const shareExpiry = document.getElementById('shareExpiry');
const createShareLinkButton = document.getElementById('createShareLinkButton');
const shareLinkResult = document.getElementById('shareLinkResult');
const shareLinkInput = document.getElementById('shareLinkInput');
const copyShareLinkButton = document.getElementById('copyShareLinkButton');
const openShareLinkButton = document.getElementById('openShareLinkButton');
const shareDialogMessage = document.getElementById('shareDialogMessage');
const closeShareDialogButton = document.getElementById('closeShareDialogButton');
const loading = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const uploadProgressWrapper = document.getElementById('uploadProgressWrapper');
const uploadProgressFill = document.getElementById('uploadProgressFill');
const uploadProgressPercent = document.getElementById('uploadProgressPercent');
const uploadDelayNotice = document.getElementById('uploadDelayNotice');
const alertContainer = document.getElementById('alertContainer');

const CHUNK_SIZE = 19 * 1024 * 1024;
const TELEGRAM_UPLOAD_COOLDOWN_START_MS = 1500;
const TELEGRAM_UPLOAD_COOLDOWN_INCREMENT_MS = 200;
const TELEGRAM_UPLOAD_COOLDOWN_MAX_MS = 3200;
let currentCategory = 'all';
let currentFolderPath = '';
let storedFiles = [];
let storedComments = [];
let commentFileFilter = '';
let availableFolders = [];
let pendingFolderDelete = '';
let pendingFolderHasFiles = false;
let fileSearchQuery = '';
let fileSortMode = 'newest';
let fileViewMode = 'grid';
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
let lightboxImages = [];
let lightboxIndex = 0;
let lightboxRequestId = 0;
let currentTextPreviewFileId = '';
let currentTextPreviewCleanup = null;
let textPreviewRequestId = 0;
let currentMediaPreviewFileId = '';
let pendingEditFileId = '';
let pendingShareFileId = '';
const selectedFileIds = new Set();

// Zarządzanie trybem (admin / gość)
function enterApp(mode) {
    welcomeScreen.style.display = 'none';
    mainApp.style.display = 'block';

    if (mode === 'admin') {
        uploadSection.style.display = 'block';
        riskZone.style.display = 'block';
        createFolderButton.style.display = 'block';
        manageSharesButton.style.display = 'block';
        bulkActions.style.display = 'flex';
        modeBadge.innerText = '🔓 Tryb: Administrator';
        switchModeBtn.innerText = '🚪 Wyloguj się';
    } else {
        uploadSection.style.display = 'none';
        riskZone.style.display = 'none';
        createFolderButton.style.display = 'none';
        manageSharesButton.style.display = 'none';
        activeSharesPanel.hidden = true;
        bulkActions.style.display = 'none';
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

clearCommentFilterButton.addEventListener('click', () => {
    commentFileFilter = '';
    renderComments(storedComments, storedFiles);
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
    selectedFileIds.clear();
    renderFolderList();
    renderFiles(storedFiles);
});

async function loadActiveShares() {
    activeSharesList.replaceChildren();
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        activeSharesList.textContent = 'Zaloguj się ponownie jako administrator.';
        return;
    }

    activeSharesList.textContent = 'Ładowanie linków...';
    try {
        const res = await fetch('/api/manage-shares', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'list', password })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'success') {
            throw new Error(data.error || 'Nie udało się pobrać linków.');
        }

        activeSharesList.replaceChildren();
        if (data.shares.length === 0) {
            activeSharesList.textContent = 'Brak aktywnych linków.';
            return;
        }

        data.shares.forEach(share => {
            const item = document.createElement('div');
            item.className = 'active-share-item';
            const details = document.createElement('div');
            details.className = 'active-share-details';
            const fileName = document.createElement('strong');
            fileName.textContent = share.fileName;
            const expiry = document.createElement('small');
            expiry.textContent = `Wygasa: ${new Date(share.expiresAt).toLocaleString('pl-PL')}`;
            details.append(fileName, expiry);

            const revokeButton = document.createElement('button');
            revokeButton.type = 'button';
            revokeButton.className = 'active-share-revoke';
            revokeButton.textContent = 'Unieważnij';
            revokeButton.addEventListener('click', async () => {
                if (!confirm(`Unieważnić link do pliku „${share.fileName}”?`)) return;
                revokeButton.disabled = true;
                try {
                    const revokeRes = await fetch('/api/manage-shares', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            action: 'revoke',
                            fileId: share.fileId,
                            shareId: share.id,
                            password
                        })
                    });
                    const revokeData = await revokeRes.json();
                    if (!revokeRes.ok || revokeData.status !== 'success') {
                        throw new Error(revokeData.error || 'Nie udało się unieważnić linku.');
                    }
                    await loadActiveShares();
                } catch (err) {
                    showAlert(`⚠️ ${err.message}`, true);
                    revokeButton.disabled = false;
                }
            });
            item.append(details, revokeButton);
            activeSharesList.append(item);
        });
    } catch (err) {
        activeSharesList.textContent = err.message;
    }
}

manageSharesButton.addEventListener('click', async () => {
    activeSharesPanel.hidden = !activeSharesPanel.hidden;
    if (!activeSharesPanel.hidden) await loadActiveShares();
});

chooseFilesButton.addEventListener('click', () => fileInput.click());

fileSearchInput.addEventListener('input', () => {
    fileSearchQuery = fileSearchInput.value.trim().toLocaleLowerCase('pl');
    applyCurrentFilter();
});

fileSortSelect.addEventListener('change', () => {
    fileSortMode = fileSortSelect.value;
    renderFiles(storedFiles);
});

function setFileViewMode(mode) {
    fileViewMode = mode;
    filesGrid.classList.toggle('list-view', fileViewMode === 'list');
    gridViewButton.classList.toggle('active', fileViewMode === 'grid');
    listViewButton.classList.toggle('active', fileViewMode === 'list');
    gridViewButton.setAttribute('aria-pressed', String(fileViewMode === 'grid'));
    listViewButton.setAttribute('aria-pressed', String(fileViewMode === 'list'));
}

gridViewButton.addEventListener('click', () => setFileViewMode('grid'));
listViewButton.addEventListener('click', () => setFileViewMode('list'));

downloadFolderZipButton.addEventListener('click', downloadCurrentFolderZip);

function createCrc32Table() {
    return Array.from({ length: 256 }, (_, value) => {
        let crc = value;
        for (let bit = 0; bit < 8; bit++) {
            crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
        }
        return crc >>> 0;
    });
}

const crc32Table = createCrc32Table();

function calculateCrc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = crc32Table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}

function createZipHeaders(nameBytes, crc, size, offset, dosTime, dosDate) {
    const local = new Uint8Array(30 + nameBytes.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, size, true);
    localView.setUint32(22, size, true);
    localView.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);

    const central = new Uint8Array(46 + nameBytes.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, dosTime, true);
    centralView.setUint16(14, dosDate, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, size, true);
    centralView.setUint32(24, size, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    return { local, central };
}

async function getFileBlob(file) {
    const partIndexes = Array.isArray(file.parts)
        ? file.parts.map((part, index) => part ? index : -1).filter(index => index >= 0)
        : [0];
    if (partIndexes.length === 0) throw new Error(`Brak zapisanych części pliku „${file.name}”.`);

    const chunks = [];
    for (let index = 0; index < partIndexes.length; index++) {
        const response = await fetchFile(file.id, `part=${partIndexes[index]}`);
        if (!response.ok) throw new Error(`Nie udało się pobrać pliku „${file.name}”.`);
        chunks.push(await response.blob());
    }
    return new Blob(chunks);
}

async function downloadCurrentFolderZip() {
    const prefix = currentFolderPath ? `${currentFolderPath}/` : '';
    const files = storedFiles.filter(file => {
        const path = file.folder_path || '';
        return currentFolderPath ? path === currentFolderPath || path.startsWith(prefix) : true;
    });
    if (files.length === 0) {
        folderZipProgress.innerText = 'W tym folderze nie ma plików do spakowania.';
        return;
    }

    const expectedSize = files.reduce((total, file) => total + (Number(file.size) || 0), 0);
    if (files.length > 65535 || expectedSize > 0xffffffff) {
        folderZipProgress.innerText = 'Folder jest zbyt duży dla archiwum ZIP tworzonego w przeglądarce (limit 4 GB).';
        return;
    }

    downloadFolderZipButton.disabled = true;
    const zipParts = [];
    const centralParts = [];
    let offset = 0;
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    try {
        for (let index = 0; index < files.length; index++) {
            const file = files[index];
            folderZipProgress.innerText = `Pobieram i pakuję ${index + 1} z ${files.length}: ${file.name}`;
            const blob = await getFileBlob(file);
            if (blob.size > 0xffffffff) throw new Error('Pojedynczy plik przekracza limit ZIP 4 GB.');

            const relativeFolder = (file.folder_path || '')
                .slice(currentFolderPath ? currentFolderPath.length : 0)
                .replace(/^\/+/, '');
            const archivePath = `${relativeFolder ? `${relativeFolder}/` : ''}${file.name}`;
            const nameBytes = new TextEncoder().encode(archivePath);
            const crc = calculateCrc32(new Uint8Array(await blob.arrayBuffer()));
            const headers = createZipHeaders(nameBytes, crc, blob.size, offset, dosTime, dosDate);
            zipParts.push(headers.local, blob);
            centralParts.push(headers.central);
            offset += headers.local.length + blob.size;
        }

        const centralSize = centralParts.reduce((total, part) => total + part.length, 0);
        const end = new Uint8Array(22);
        const endView = new DataView(end.buffer);
        endView.setUint32(0, 0x06054b50, true);
        endView.setUint16(8, files.length, true);
        endView.setUint16(10, files.length, true);
        endView.setUint32(12, centralSize, true);
        endView.setUint32(16, offset, true);

        const zip = new Blob([...zipParts, ...centralParts, end], { type: 'application/zip' });
        const objectUrl = URL.createObjectURL(zip);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `${currentFolderPath.split('/').pop() || 'folder-glowny'}.zip`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
        folderZipProgress.innerText = `Gotowe — spakowano ${formatFileCount(files.length)}.`;
    } catch (err) {
        folderZipProgress.innerText = `Błąd tworzenia archiwum: ${err.message}`;
    } finally {
        downloadFolderZipButton.disabled = false;
    }
}

filesGrid.addEventListener('click', (event) => {
    const fileCard = event.target.closest('.file-card:not(.folder-card)');
    if (fileCard && !event.target.closest('button, a, input, video, audio, select, textarea')) {
        commentFileFilter = fileCard.dataset.fileId || '';
        renderComments(storedComments, storedFiles);
        return;
    }

    const privateButton = event.target.closest('.btn-private-file');
    if (privateButton) {
        toggleFilePrivate(privateButton.dataset.fileId);
        return;
    }

    const pinButton = event.target.closest('.btn-pin-file');
    if (pinButton) {
        toggleFilePinned(pinButton.dataset.fileId);
        return;
    }

    const editButton = event.target.closest('.btn-edit-file');
    if (editButton) {
        openFileEditDialog(editButton.dataset.fileId);
        return;
    }

    const textButton = event.target.closest('.text-preview-button');
    if (textButton) {
        openTextPreview(textButton.dataset.fileId, textButton.dataset.fileName);
        return;
    }

    const copyButton = event.target.closest('.btn-copy-link');
    if (copyButton) {
        const file = storedFiles.find(item => item.id === copyButton.dataset.fileId);
        if (file?.private) openShareDialog(file);
        else copyFileLink(copyButton.dataset.fileId, copyButton);
        return;
    }

    const privateDownload = event.target.closest('.private-download');
    if (privateDownload) {
        downloadPrivateFile(privateDownload.dataset.fileId, privateDownload.dataset.fileName);
        return;
    }

    const privateMediaButton = event.target.closest('.private-media-button');
    if (privateMediaButton) {
        const file = storedFiles.find(item => item.id === privateMediaButton.dataset.fileId);
        if (file) openMediaPreview(file);
        return;
    }

    const mediaPreviewButton = event.target.closest('.media-preview-button');
    if (mediaPreviewButton) {
        const file = storedFiles.find(item => item.id === mediaPreviewButton.dataset.fileId);
        if (file) openMediaPreview(file);
        return;
    }

    const imageButton = event.target.closest('.image-preview-button');
    if (imageButton) {
        openLightbox(imageButton.dataset.fileId);
        return;
    }

    const openButton = event.target.closest('.folder-open-button');
    if (openButton) {
        currentFolderPath = decodeURIComponent(openButton.dataset.folderTarget);
        selectedFileIds.clear();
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

filesGrid.addEventListener('change', event => {
    const checkbox = event.target.closest('.file-select-checkbox');
    if (!checkbox) return;
    if (checkbox.checked) selectedFileIds.add(checkbox.dataset.fileId);
    else selectedFileIds.delete(checkbox.dataset.fileId);
    checkbox.closest('.file-select-label').classList.toggle('selected', checkbox.checked);
    updateBulkActions();
});

filesGrid.addEventListener('play', event => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || video.dataset.subtitleChecked) return;
    video.dataset.subtitleChecked = 'true';
    const file = storedFiles.find(item => item.id === video.dataset.fileId);
    if (file) attachMatchingSubtitleTrack(video, file);
}, true);

bulkClearButton.addEventListener('click', () => {
    selectedFileIds.clear();
    filesGrid.querySelectorAll('.file-select-checkbox').forEach(checkbox => {
        checkbox.checked = false;
    });
    updateBulkActions();
});

bulkMoveButton.addEventListener('click', () => runBulkFileAction('move'));
bulkPrivacyButton.addEventListener('click', () => runBulkFileAction('privacy'));
bulkDeleteButton.addEventListener('click', () => runBulkFileAction('delete'));

async function runBulkFileAction(action) {
    const ids = [...selectedFileIds];
    if (ids.length === 0) return;
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        showAlert('⚠️ Zaloguj się ponownie jako administrator.', true);
        return;
    }

    if (action === 'delete' && !confirm(`Czy na pewno trwale usunąć ${formatFileCount(ids.length)}?`)) return;
    [bulkMoveButton, bulkPrivacyButton, bulkDeleteButton].forEach(button => {
        button.disabled = true;
    });
    bulkPrivateOnlyAdmins.disabled = true;
    try {
        const res = await fetch('/api/bulk-files', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action,
                ids,
                folderPath: bulkTargetFolder.value,
                private: bulkPrivateOnlyAdmins.checked,
                password
            })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'success') {
            showAlert(`⚠️ ${data.error || 'Operacja grupowa nie powiodła się.'}`, true);
            return;
        }

        selectedFileIds.clear();
        const successMessage = action === 'move'
            ? `📁 Przeniesiono ${formatFileCount(data.affectedCount)}.`
            : action === 'privacy'
                ? data.changedCount
                    ? `🔒 Zmieniono widoczność dla ${formatFileCount(data.changedCount)}: ${bulkPrivateOnlyAdmins.checked ? 'tylko administrator' : 'publiczna'}.`
                    : `Widoczność zaznaczonych plików jest już ustawiona poprawnie.`
                : `🗑️ Usunięto ${formatFileCount(data.affectedCount)}.`;
        showAlert(successMessage, false);
        await loadData();
    } catch (err) {
        showAlert('⚠️ Błąd połączenia podczas operacji grupowej.', true);
    } finally {
        bulkPrivateOnlyAdmins.disabled = false;
        updateBulkActions();
    }
}

cancelFolderDeleteButton.addEventListener('click', closeFolderDeleteDialog);

function isChunkedFile(file) {
    return (Array.isArray(file.parts) ? file.parts.length : 1) > 1;
}

function sortFiles(files) {
    return [...files].sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        if (fileSortMode === 'oldest') {
            return (a.uploaded_at || a.date || '').localeCompare(b.uploaded_at || b.date || '');
        }
        if (fileSortMode === 'largest') return (b.size || 0) - (a.size || 0);
        if (fileSortMode === 'name') return (a.name || '').localeCompare(b.name || '', 'pl');
        return (b.uploaded_at || b.date || '').localeCompare(a.uploaded_at || a.date || '');
    });
}

function openLightbox(fileId) {
    const visibleImages = storedFiles.filter(file => {
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        const inFolder = (file.folder_path || '') === currentFolderPath;
        const inCategory = currentCategory === 'all' || getFileCategory(file.name) === currentCategory;
        const searchText = `${file.name} ${file.description || ''}`.toLocaleLowerCase('pl');
        const matchesSearch = !fileSearchQuery || searchText.includes(fileSearchQuery);
        return inFolder && inCategory && matchesSearch && !isChunkedFile(file) && IMAGE_EXTENSIONS.includes(ext);
    });

    lightboxImages = sortFiles(visibleImages);
    lightboxIndex = lightboxImages.findIndex(file => file.id === fileId);
    if (lightboxIndex === -1) {
        const targetFile = storedFiles.find(file => file.id === fileId);
        if (!targetFile) return;
        lightboxImages = [targetFile];
        lightboxIndex = 0;
    }
    showLightboxImage();
}

function showLightboxImage() {
    const file = lightboxImages[lightboxIndex];
    if (!file) return;
    const hasMultiple = lightboxImages.length > 1;
    lightboxPrev.hidden = !hasMultiple;
    lightboxNext.hidden = !hasMultiple;
    loadLightboxImage(file);
}

async function loadLightboxImage(file) {
    const requestId = ++lightboxRequestId;
    lightboxOverlay.hidden = false;
    lightboxLoader.hidden = false;
    lightboxImage.classList.add('is-loading');
    lightboxImage.alt = file.name;
    lightboxCaption.innerText = `${file.name} — ${lightboxIndex + 1}/${lightboxImages.length}`;

    try {
        const res = await fetchFile(file.id);
        if (!res.ok) throw new Error('Nie udało się załadować zdjęcia.');
        const blob = await res.blob();
        if (requestId !== lightboxRequestId || lightboxOverlay.hidden) return;

        const url = URL.createObjectURL(blob);
        if (lightboxImage.dataset.objectUrl) URL.revokeObjectURL(lightboxImage.dataset.objectUrl);
        lightboxImage.dataset.objectUrl = url;
        lightboxImage.src = url;
        lightboxImage.classList.remove('is-loading');
        lightboxLoader.hidden = true;
    } catch (err) {
        if (requestId !== lightboxRequestId || lightboxOverlay.hidden) return;
        closeLightbox();
        showAlert(`⚠️ ${err.message}`, true);
    }
}

lightboxOpenNewButton.addEventListener('click', () => {
    const file = lightboxImages[lightboxIndex];
    if (file) openFileInNewWindow(file.id);
});

function closeLightbox() {
    lightboxRequestId++;
    lightboxOverlay.hidden = true;
    lightboxLoader.hidden = true;
    lightboxImage.classList.remove('is-loading');
    lightboxImage.removeAttribute('src');
    if (lightboxImage.dataset.objectUrl) {
        URL.revokeObjectURL(lightboxImage.dataset.objectUrl);
        delete lightboxImage.dataset.objectUrl;
    }
}

function openFileInNewWindow(fileId) {
    const file = storedFiles.find(item => item.id === fileId);
    if (!file) return;

    const popup = window.open('about:blank', '_blank');
    if (!popup) {
        showAlert('⚠️ Zezwól stronie na otwieranie nowych kart i spróbuj ponownie.', true);
        return;
    }
    popup.opener = null;

    if (!file.private) {
        popup.location.href = getFileProxyUrl(file.id);
        return;
    }

    fetchFile(file.id).then(async response => {
        if (!response.ok) throw new Error('Nie udało się otworzyć pliku.');
        const objectUrl = URL.createObjectURL(await response.blob());
        popup.location.href = objectUrl;
        const releaseWhenClosed = setInterval(() => {
            if (!popup.closed) return;
            clearInterval(releaseWhenClosed);
            URL.revokeObjectURL(objectUrl);
        }, 1000);
    }).catch(err => {
        popup.close();
        showAlert(`⚠️ ${err.message}`, true);
    });
}

async function openMediaPreview(file) {
    currentMediaPreviewFileId = file.id;
    privateMediaOverlay.hidden = false;
    privateMediaError.innerText = 'Ładowanie...';
    privateVideo.hidden = true;
    privateAudio.hidden = true;

    try {
        const res = await fetchFile(file.id);
        if (!res.ok) throw new Error('Nie udało się pobrać pliku.');
        const objectUrl = URL.createObjectURL(await res.blob());
        privateMediaError.innerText = '';
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        const player = ['mp3', 'wav'].includes(ext) ? privateAudio : privateVideo;
        const otherPlayer = player === privateVideo ? privateAudio : privateVideo;
        if (player.dataset.objectUrl) URL.revokeObjectURL(player.dataset.objectUrl);
        if (otherPlayer.dataset.objectUrl) URL.revokeObjectURL(otherPlayer.dataset.objectUrl);
        otherPlayer.pause();
        otherPlayer.removeAttribute('src');
        player.src = objectUrl;
        player.dataset.objectUrl = objectUrl;
        player.hidden = false;
        if (player === privateVideo) {
            attachMatchingSubtitleTrack(player, file);
        }
    } catch (err) {
        privateMediaError.innerText = err.message;
    }
}

function getBaseFileName(name) {
    const str = String(name || '');
    const dot = str.lastIndexOf('.');
    return (dot > 0 ? str.slice(0, dot) : str).toLocaleLowerCase('pl');
}

function findMatchingSubtitleFile(videoFile) {
    const targetBase = getBaseFileName(videoFile.name);
    const targetFolder = videoFile.folder_path || '';
    const candidates = storedFiles.filter(item =>
        !isChunkedFile(item) &&
        (item.folder_path || '') === targetFolder &&
        getBaseFileName(item.name) === targetBase &&
        /\.(vtt|srt)$/i.test(item.name)
    );
    return candidates.find(item => /\.vtt$/i.test(item.name)) || candidates[0] || null;
}

async function attachMatchingSubtitleTrack(videoEl, videoFile) {
    videoEl.querySelectorAll('track').forEach(track => track.remove());
    if (videoEl.dataset.subtitleUrl) {
        URL.revokeObjectURL(videoEl.dataset.subtitleUrl);
        delete videoEl.dataset.subtitleUrl;
    }

    const subtitleFile = findMatchingSubtitleFile(videoFile);
    if (!subtitleFile) return;

    try {
        const res = await fetchFile(subtitleFile.id);
        if (!res.ok) return;
        let text = await res.text();
        if (/\.srt$/i.test(subtitleFile.name) && window.MagazynPreviewers) {
            text = window.MagazynPreviewers.srtToVtt(text);
        }
        const vttUrl = URL.createObjectURL(new Blob([text], { type: 'text/vtt' }));
        videoEl.dataset.subtitleUrl = vttUrl;
        const track = document.createElement('track');
        track.kind = 'subtitles';
        track.label = `Napisy (${subtitleFile.name})`;
        track.srclang = 'pl';
        track.src = vttUrl;
        track.default = true;
        videoEl.append(track);
        if (videoEl.textTracks && videoEl.textTracks[0]) {
            videoEl.textTracks[0].mode = 'showing';
        }
    } catch (_) {}
}

function closePrivateMedia() {
    privateMediaOverlay.hidden = true;
    [privateVideo, privateAudio].forEach(player => {
        player.pause();
        player.removeAttribute('src');
        player.querySelectorAll('track').forEach(track => track.remove());
        if (player.dataset.objectUrl) URL.revokeObjectURL(player.dataset.objectUrl);
        if (player.dataset.subtitleUrl) URL.revokeObjectURL(player.dataset.subtitleUrl);
        delete player.dataset.objectUrl;
        delete player.dataset.subtitleUrl;
        player.hidden = true;
    });
    privateMediaError.innerText = '';
}

privateMediaClose.addEventListener('click', closePrivateMedia);
privateMediaOpenNewButton.addEventListener('click', () => {
    if (currentMediaPreviewFileId) openFileInNewWindow(currentMediaPreviewFileId);
});
privateMediaOverlay.addEventListener('click', event => {
    if (event.target === privateMediaOverlay) closePrivateMedia();
});

async function toggleFilePrivate(fileId) {
    const file = storedFiles.find(item => item.id === fileId);
    if (!file) return;
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) return;

    try {
        const res = await fetch('/api/update-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: fileId, password, private: !file.private })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'success') {
            showAlert(`⚠️ ${data.error || 'Nie udało się zmienić widoczności.'}`, true);
            return;
        }
        showAlert(file.private ? '🔓 Plik jest teraz widoczny dla gości.' : '🔒 Plik jest teraz tylko dla administratora.', false);
        await loadData();
    } catch (err) {
        showAlert('⚠️ Błąd połączenia podczas zmiany widoczności.', true);
    }
}

async function toggleFilePinned(fileId) {
    const file = storedFiles.find(item => item.id === fileId);
    if (!file) return;
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) return;

    try {
        const res = await fetch('/api/update-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: fileId, password, pinned: !file.pinned })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'success') {
            showAlert(`⚠️ ${data.error || 'Nie udało się zmienić przypięcia.'}`, true);
            return;
        }
        showAlert(file.pinned ? '📍 Odpięto plik.' : '📌 Przypięto plik.', false);
        await loadData();
    } catch (err) {
        showAlert('⚠️ Błąd połączenia podczas przypinania pliku.', true);
    }
}

function openFileEditDialog(fileId) {
    const file = storedFiles.find(item => item.id === fileId);
    if (!file) return;
    pendingEditFileId = fileId;
    fileEditName.value = file.name || '';
    fileEditDescription.value = file.description || '';
    fileEditFolder.innerHTML = '<option value="">Folder główny</option>' + [...new Set(availableFolders)]
        .sort((a, b) => a.localeCompare(b, 'pl'))
        .map(path => `<option value="${escapeHtml(path)}">${escapeHtml(path)}</option>`)
        .join('');
    fileEditFolder.value = file.folder_path || '';
    fileEditMessage.innerText = '';
    fileEditDialog.hidden = false;
    fileEditName.focus();
}

function closeFileEditDialog() {
    fileEditDialog.hidden = true;
    fileEditMessage.innerText = '';
    pendingEditFileId = '';
}

fileEditCancel.addEventListener('click', closeFileEditDialog);
fileEditForm.addEventListener('submit', async event => {
    event.preventDefault();
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        fileEditMessage.innerText = 'Zaloguj się ponownie jako administrator.';
        return;
    }

    fileEditSubmit.disabled = true;
    try {
        const res = await fetch('/api/update-file', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: pendingEditFileId,
                password,
                name: fileEditName.value,
                description: fileEditDescription.value,
                folder_path: fileEditFolder.value
            })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'success') {
            fileEditMessage.innerText = data.error || 'Nie udało się zapisać zmian.';
            return;
        }
        closeFileEditDialog();
        showAlert('✏️ Zapisano nazwę i opis pliku.', false);
        await loadData();
    } catch (err) {
        fileEditMessage.innerText = 'Błąd połączenia podczas zapisywania.';
    } finally {
        fileEditSubmit.disabled = false;
    }
});

async function copyFileLink(fileId, button) {
    const url = new URL(getFileProxyUrl(fileId), window.location.origin).href;
    try {
        await navigator.clipboard.writeText(url);
        showCopyTooltip(button, 'Skopiowano!');
    } catch (err) {
        const textArea = document.createElement('textarea');
        textArea.value = url;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
        showCopyTooltip(button, 'Skopiowano!');
    }
}

function openShareDialog(file) {
    pendingShareFileId = file.id;
    shareFileName.innerText = file.name;
    shareExpiry.value = '7';
    shareLinkInput.value = '';
    shareLinkResult.hidden = true;
    shareDialogMessage.innerText = '';
    shareDialog.hidden = false;
}

function closeShareDialog() {
    shareDialog.hidden = true;
    pendingShareFileId = '';
    shareLinkInput.value = '';
    shareDialogMessage.innerText = '';
}

closeShareDialogButton.addEventListener('click', closeShareDialog);
shareDialog.addEventListener('click', event => {
    if (event.target === shareDialog) closeShareDialog();
});

createShareLinkButton.addEventListener('click', async () => {
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password || !pendingShareFileId) {
        shareDialogMessage.innerText = 'Zaloguj się ponownie jako administrator.';
        return;
    }

    createShareLinkButton.disabled = true;
    shareDialogMessage.innerText = 'Tworzę link...';
    try {
        const res = await fetch('/api/create-share', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: pendingShareFileId,
                password,
                expiresInDays: Number(shareExpiry.value)
            })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'success') {
            shareDialogMessage.innerText = data.error || 'Nie udało się utworzyć linku.';
            return;
        }

        shareLinkInput.value = data.url;
        shareLinkResult.hidden = false;
        shareDialogMessage.innerText = `Link ważny do ${new Date(data.expiresAt).toLocaleString('pl-PL')}.`;
    } catch (err) {
        shareDialogMessage.innerText = 'Błąd połączenia podczas tworzenia linku.';
    } finally {
        createShareLinkButton.disabled = false;
    }
});

copyShareLinkButton.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(shareLinkInput.value);
        shareDialogMessage.innerText = 'Link skopiowany.';
    } catch (err) {
        shareLinkInput.select();
        document.execCommand('copy');
        shareDialogMessage.innerText = 'Link skopiowany.';
    }
});

openShareLinkButton.addEventListener('click', () => {
    window.open(shareLinkInput.value, '_blank', 'noopener,noreferrer');
});

async function downloadPrivateFile(fileId, fileName) {
    try {
        const res = await fetchFile(fileId);
        if (!res.ok) throw new Error('Nie udało się pobrać pliku.');
        const objectUrl = URL.createObjectURL(await res.blob());
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    } catch (err) {
        showAlert(`⚠️ ${err.message}`, true);
    }
}

function showCopyTooltip(button, text) {
    let tooltip = button.querySelector('.copy-tooltip');
    if (!tooltip) {
        tooltip = document.createElement('span');
        tooltip.className = 'copy-tooltip';
        button.appendChild(tooltip);
    }
    tooltip.innerText = text;
    tooltip.classList.add('visible');
    setTimeout(() => tooltip.classList.remove('visible'), 1600);
}

function moveLightbox(direction) {
    if (lightboxImages.length === 0) return;
    lightboxIndex = (lightboxIndex + direction + lightboxImages.length) % lightboxImages.length;
    showLightboxImage();
}

lightboxClose.addEventListener('click', closeLightbox);
lightboxPrev.addEventListener('click', () => moveLightbox(-1));
lightboxNext.addEventListener('click', () => moveLightbox(1));
lightboxOverlay.addEventListener('click', event => {
    if (event.target === lightboxOverlay || event.target.classList.contains('preview-stage')) closeLightbox();
});
async function fetchFileArrayBufferWithParts(file, onProgress) {
    const partIndexes = Array.isArray(file.parts)
        ? file.parts.map((part, index) => part ? index : -1).filter(index => index >= 0)
        : [0];
    if (partIndexes.length === 0) throw new Error('Brak zapisanych części pliku.');

    const chunks = [];
    for (let i = 0; i < partIndexes.length; i++) {
        if (typeof onProgress === 'function') {
            onProgress(i + 1, partIndexes.length);
        }
        const res = await fetchFile(file.id, `part=${partIndexes[i]}`);
        if (!res.ok) throw new Error(`Nie udało się pobrać części ${i + 1} z ${partIndexes.length}.`);
        chunks.push(await res.blob());
    }
    return await new Blob(chunks).arrayBuffer();
}

function closeTextPreview() {
    textPreviewRequestId++;
    textPreviewOverlay.hidden = true;
    if (typeof currentTextPreviewCleanup === 'function') {
        try { currentTextPreviewCleanup(); } catch (_) {}
    }
    currentTextPreviewCleanup = null;
    currentTextPreviewFileId = '';
    textPreviewToolbar.replaceChildren();
    textPreviewToolbar.hidden = true;
    textPreviewBody.replaceChildren();
}

async function openTextPreview(fileId, fileName) {
    const requestId = ++textPreviewRequestId;
    if (typeof currentTextPreviewCleanup === 'function') {
        try { currentTextPreviewCleanup(); } catch (_) {}
        currentTextPreviewCleanup = null;
    }

    const file = storedFiles.find(item => item.id === fileId) || { id: fileId, name: fileName, size: 0 };
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const isUntrustedHtmlOrSvg = ['svg', 'html', 'htm'].includes(ext);

    currentTextPreviewFileId = fileId;
    textPreviewTitle.innerText = file.name;
    textPreviewOpenNewButton.hidden = isUntrustedHtmlOrSvg || isChunkedFile(file);
    textPreviewToolbar.replaceChildren();
    textPreviewToolbar.hidden = true;
    textPreviewOverlay.hidden = false;

    const loadAndRender = async () => {
        textPreviewBody.innerHTML = '<div class="preview-loading-state"><div class="spinner"></div><span id="previewLoadingStatus">Wczytywanie podglądu...</span></div>';
        const statusEl = textPreviewBody.querySelector('#previewLoadingStatus');

        try {
            const arrayBuffer = isChunkedFile(file)
                ? await fetchFileArrayBufferWithParts(file, (part, total) => {
                    if (statusEl) statusEl.textContent = `Pobieram część ${part} z ${total}...`;
                })
                : await (async () => {
                    const res = await fetchFile(file.id);
                    if (!res.ok) throw new Error('Nie udało się pobrać pliku.');
                    return await res.arrayBuffer();
                })();

            if (requestId !== textPreviewRequestId || textPreviewOverlay.hidden) return;

            if (window.MagazynPreviewers) {
                const cleanup = await window.MagazynPreviewers.renderFilePreview({
                    toolbar: textPreviewToolbar,
                    body: textPreviewBody,
                    file,
                    arrayBuffer
                });
                if (requestId !== textPreviewRequestId || textPreviewOverlay.hidden) {
                    if (typeof cleanup === 'function') cleanup();
                    return;
                }
                currentTextPreviewCleanup = cleanup;
                textPreviewToolbar.hidden = textPreviewToolbar.children.length === 0;
            } else {
                const pre = document.createElement('pre');
                pre.className = 'preview-fallback-pre';
                pre.textContent = new TextDecoder('utf-8').decode(arrayBuffer) || '(Plik jest pusty)';
                textPreviewBody.replaceChildren(pre);
            }
        } catch (err) {
            if (requestId !== textPreviewRequestId || textPreviewOverlay.hidden) return;
            textPreviewBody.innerHTML = `<div class="preview-warning">${escapeHtml(err.message)}</div>`;
        }
    };

    if (isChunkedFile(file)) {
        const partsCount = Array.isArray(file.parts) ? file.parts.filter(Boolean).length : 1;
        const gate = document.createElement('div');
        gate.className = 'preview-chunked-gate';
        gate.innerHTML = `
            <div class="preview-chunked-icon">📦</div>
            <h3>Plik wieloczęściowy (${partsCount} części)</h3>
            <p>Ten plik ma rozmiar <strong>${formatBytes(file.size)}</strong> i jest podzielony na ${partsCount} części po maks. 19 MB. Aby oszczędzać transfer, części nie są pobierane automatycznie.</p>
            <button type="button" class="preview-load-chunked-btn">⬇️ Wczytaj podgląd</button>
        `;
        gate.querySelector('.preview-load-chunked-btn').addEventListener('click', loadAndRender);
        textPreviewBody.replaceChildren(gate);
        return;
    }

    await loadAndRender();
}

textPreviewOpenNewButton.addEventListener('click', () => {
    if (currentTextPreviewFileId) openFileInNewWindow(currentTextPreviewFileId);
});

textPreviewClose.addEventListener('click', closeTextPreview);
textPreviewOverlay.addEventListener('click', event => {
    if (event.target === textPreviewOverlay) closeTextPreview();
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !privateMediaOverlay.hidden) {
        closePrivateMedia();
        return;
    }
    if (event.key === 'Escape' && !textPreviewOverlay.hidden) {
        closeTextPreview();
        return;
    }
    if (lightboxOverlay.hidden) return;
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') moveLightbox(-1);
    if (event.key === 'ArrowRight') moveLightbox(1);
});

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

function getFileProxyUrl(fileId, extraParams = '') {
    const params = new URLSearchParams(extraParams);
    const query = params.toString();
    return `/api/file/${encodeURIComponent(fileId)}${query ? `?${query}` : ''}`;
}

function fetchFile(fileId, extraParams = '') {
    const password = sessionStorage.getItem('upload_pass') || '';
    const headers = password ? { 'X-Upload-Password': password } : {};
    return fetch(getFileProxyUrl(fileId, extraParams), { headers });
}

async function loadData() {
    try {
        const password = sessionStorage.getItem('upload_pass') || '';
        const res = await fetch('/api/data', {
            headers: password ? { 'X-Upload-Password': password } : {}
        });
        const data = await res.json();
        storedFiles = Array.isArray(data.files) ? data.files : [];
        storedComments = Array.isArray(data.comments) ? data.comments : [];
        for (const id of selectedFileIds) {
            if (!storedFiles.some(file => file.id === id)) selectedFileIds.delete(id);
        }
        availableFolders = Array.isArray(data.folders) ? data.folders : [];
        renderFolderList();
        renderFiles(storedFiles);
        renderComments(storedComments, storedFiles);
        updateStorageStats();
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
    if (!folderPath) {
        return storedFiles.filter(file => !(file.folder_path || '')).length;
    }
    const prefix = `${folderPath}/`;
    return storedFiles.filter(file => {
        const fileFolderPath = file.folder_path || '';
        return fileFolderPath === folderPath || fileFolderPath.startsWith(prefix);
    }).length;
}

function updateStorageStats() {
    const totalSize = storedFiles.reduce((sum, file) => sum + (Number(file.size) || 0), 0);
    const rootFiles = storedFiles.filter(file => !(file.folder_path || '')).length;
    storageText.innerText = `Łącznie: ${formatBytes(totalSize)} • Folder główny: ${formatFileCount(rootFiles)}`;

    const visibleFolderFiles = storedFiles.filter(file =>
        (file.folder_path || '') === currentFolderPath
    );
    document.querySelectorAll('[data-count-category]').forEach(badge => {
        const category = badge.dataset.countCategory;
        const count = category === 'all'
            ? visibleFolderFiles.length
            : visibleFolderFiles.filter(file => getFileCategory(file.name) === category).length;
        badge.innerText = count;
    });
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
        `<button type="button" class="user-folder-btn${currentFolderPath ? '' : ' active'}" data-folder-path="">📂 Folder główny <span class="folder-count">${countFilesInFolder('')}</span></button>`,
        ...folders.map(path => {
            const depth = path.split('/').length - 1;
            const name = path.split('/').pop();
            const activeClass = path === currentFolderPath ? ' active' : '';
            return `<button type="button" class="user-folder-btn${activeClass}" data-folder-path="${encodeURIComponent(path)}" style="padding-left: ${12 + depth * 14}px;">📁 ${escapeHtml(name)} <span class="folder-count">${countFilesInFolder(path)}</span></button>`;
        })
    ];
    userFoldersList.innerHTML = folderButtons.join('');
    const previousTarget = bulkTargetFolder.value;
    bulkTargetFolder.innerHTML = '<option value="">Folder główny</option>' + folders.map(path =>
        `<option value="${escapeHtml(path)}">${escapeHtml(path)}</option>`
    ).join('');
    if (folders.includes(previousTarget)) bulkTargetFolder.value = previousTarget;
    updateBulkActions();
    updateFolderContext();
}

function updateBulkActions() {
    const count = selectedFileIds.size;
    bulkSelectedCount.innerText = count ? `Zaznaczono: ${formatFileCount(count)}` : 'Zaznacz pliki';
    bulkMoveButton.disabled = count === 0;
    bulkPrivacyButton.disabled = count === 0;
    bulkDeleteButton.disabled = count === 0;
    bulkClearButton.disabled = count === 0;
}

function renderFiles(files) {
    filesGrid.classList.toggle('list-view', fileViewMode === 'list');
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
    const sortedFiles = sortFiles(files);
    const fileCards = sortedFiles.map(file => {
        const ext = file.name.split('.').pop().toLowerCase();
        const category = getFileCategory(file.name);
        const fileFolderPath = file.folder_path || '';
        const fileLocation = fileFolderPath ? `${fileFolderPath}/${file.name}` : `Folder główny/${file.name}`;
        const fileDescription = file.description || '';
        const searchText = `${file.name} ${fileDescription}`.toLocaleLowerCase('pl');
        const partsCount = file.parts ? file.parts.length : 1;
        const isChunked = isChunkedFile(file);
        const proxyUrl = getFileProxyUrl(file.id);

        let previewHtml = `<span style="font-size: 35px;">${isChunked ? '📦' : '📄'}</span>`;
        const previewInfo = window.MagazynPreviewers?.getPreviewInfo(file.name) || null;
        
        if (!isChunked) {
            if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
                previewHtml = file.private
                    ? `<button type="button" class="image-preview-button private-image-preview" data-file-id="${escapeHtml(file.id)}" aria-label="Powiększ ${escapeHtml(file.name)}"><span>🔒 Podgląd administratora</span></button>`
                    : `<button type="button" class="image-preview-button" data-file-id="${escapeHtml(file.id)}" aria-label="Powiększ ${escapeHtml(file.name)}"><img src="${proxyUrl}" class="preview-thumb" alt="${escapeHtml(file.name)}" loading="lazy"></button>`;
            } else if (['mp4', 'webm', 'ogg', 'mov'].includes(ext)) {
                previewHtml = file.private
                    ? `<button type="button" class="private-media-button" data-file-id="${escapeHtml(file.id)}">🔒 Podgląd administratora</button>`
                    : `<div class="media-preview-content"><video src="${proxyUrl}" controls playsinline preload="metadata" class="preview-thumb" data-file-id="${escapeHtml(file.id)}"></video><button type="button" class="media-preview-button" data-file-id="${escapeHtml(file.id)}">⛶ Podgląd w oknie</button></div>`;
            } else if (['mp3', 'wav'].includes(ext)) {
                previewHtml = file.private
                    ? `<button type="button" class="private-media-button" data-file-id="${escapeHtml(file.id)}">🔒 Podgląd administratora</button>`
                    : `<div class="media-preview-content"><audio src="${proxyUrl}" controls></audio><button type="button" class="media-preview-button" data-file-id="${escapeHtml(file.id)}">⛶ Podgląd w oknie</button></div>`;
            } else if (previewInfo) {
                previewHtml = `<button type="button" class="text-preview-button" data-file-id="${escapeHtml(file.id)}" data-file-name="${escapeHtml(file.name)}"><span>${previewInfo.icon}</span><small>${escapeHtml(previewInfo.label)}</small></button>`;
            }
        } else {
            const chunkPreviewBtn = previewInfo
                ? `<button type="button" class="chunked-preview-button text-preview-button" data-file-id="${escapeHtml(file.id)}" data-file-name="${escapeHtml(file.name)}">👁️ Podgląd (${escapeHtml(previewInfo.label)})</button>`
                : '';
            previewHtml = `<div class="chunked-thumb-box"><span class="chunked-thumb-icon">📦</span><span>Archiwum (${partsCount} części)</span>${chunkPreviewBtn}</div>`;
        }
        if (category === 'torrents') {
            previewHtml = '<div class="torrent-preview">🧲<br>Plik torrent</div>';
        }

        const downloadButton = isChunked
            ? `<button onclick="downloadMergedFile('${escapeHtml(file.id)}', '${escapeHtml(file.name)}', ${partsCount})" class="btn-download" style="width:100%; border:none; cursor:pointer;">⬇️ Pobierz i scal (${partsCount} cz.)</button>`
            : file.private
                ? `<button type="button" class="btn-download private-download" data-file-id="${escapeHtml(file.id)}" data-file-name="${escapeHtml(file.name)}">⬇️ Pobierz</button>`
                : `<a href="${proxyUrl}" download="${escapeHtml(file.name)}" class="btn-download">⬇️ Pobierz</a>`;
        const copyButton = `<button type="button" class="btn-copy-link" data-file-id="${escapeHtml(file.id)}" title="${file.private ? 'Skopiuj link (dostępny tylko dla admina)' : 'Skopiuj bezpośredni link'}">🔗</button>`;
        const isAdmin = sessionStorage.getItem('magazyn_mode') === 'admin';
        const deleteButton = isAdmin
            ? `<button onclick="deleteFile('${escapeHtml(file.id)}', '${escapeHtml(file.name)}')" class="btn-delete" title="Usuń plik">🗑️</button>`
            : '';
        const editButton = isAdmin
            ? `<button type="button" class="btn-edit-file" data-file-id="${escapeHtml(file.id)}" title="Edytuj nazwę i opis">✏️</button>`
            : '';
        const pinButton = isAdmin
            ? `<button type="button" class="btn-pin-file${file.pinned ? ' pinned' : ''}" data-file-id="${escapeHtml(file.id)}" title="${file.pinned ? 'Odepnij plik' : 'Przypnij plik'}">${file.pinned ? '📌' : '📍'}</button>`
            : '';
        const privateButton = isAdmin
            ? `<button type="button" class="btn-private-file${file.private ? ' private' : ''}" data-file-id="${escapeHtml(file.id)}" title="${file.private ? 'Prywatny — tylko dla admina' : 'Udostępniony — widoczny dla gości'}">${file.private ? '🔒' : '🔓'}</button>`
            : '';
        const selectCheckbox = isAdmin
            ? `<label class="file-select-label${selectedFileIds.has(file.id) ? ' selected' : ''}" title="Zaznacz plik"><input type="checkbox" class="file-select-checkbox" data-file-id="${escapeHtml(file.id)}"${selectedFileIds.has(file.id) ? ' checked' : ''}><span class="sr-only">Zaznacz ${escapeHtml(file.name)}</span></label>`
            : '';

        return `
             <div class="file-card" data-category="${category}" data-folder-path="${encodeURIComponent(fileFolderPath)}" data-file-id="${escapeHtml(file.id)}" data-search-text="${escapeHtml(searchText)}">
                ${selectCheckbox}
                <div class="file-body">
                    <div class="thumb-container">${previewHtml}</div>
                    <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
                    <div class="file-location" title="${escapeHtml(fileLocation)}">${escapeHtml(fileLocation)}</div>
                    ${fileDescription ? `<div class="file-description" title="${escapeHtml(fileDescription)}">${escapeHtml(fileDescription)}</div>` : ''}
                    <div class="file-size">Rozmiar: ${formatBytes(file.size)}<br>Dodano: ${escapeHtml(file.date)}</div>
                </div>
                <div class="card-actions">
                    ${downloadButton}
                    ${copyButton}
                </div>
                ${editButton}
                ${pinButton}
                ${privateButton}
                ${deleteButton}
            </div>
        `;
    }).join('');
    filesGrid.querySelectorAll('video[data-subtitle-url]').forEach(video => {
        URL.revokeObjectURL(video.dataset.subtitleUrl);
    });
    filesGrid.innerHTML = folderCards + fileCards;

    updateStorageStats();
    applyCurrentFilter();
}
async function downloadMergedFile(fileId, fileName, totalParts) {
    uploadProgressWrapper.style.display = 'none';
    loading.style.display = 'flex';
    const blobs = [];

    try {
        for (let p = 0; p < totalParts; p++) {
            loadingText.innerText = `Pobieram i scalam: ${fileName} (część ${p + 1} z ${totalParts})...`;
            const res = await fetchFile(fileId, `part=${p}`);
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
    const selectedReference = select.value;
    select.innerHTML = '<option value="">-- Brak odnośnika --</option>' + 
        files.map(f => `<option value="${escapeHtml(f.name)}">${escapeHtml(f.name)}</option>`).join('');
    if (files.some(file => file.name === selectedReference)) select.value = selectedReference;

    const list = document.getElementById('commentsList');
    const selectedFile = files.find(file => file.id === commentFileFilter);
    if (commentFileFilter && !selectedFile) commentFileFilter = '';
    const visibleComments = comments
        .map((comment, index) => ({ comment, index }))
        .filter(({ comment }) => !commentFileFilter || comment.file_ref === selectedFile.name)
        .reverse();

    commentFilterLabel.textContent = commentFileFilter
        ? `Komentarze dla pliku: ${selectedFile.name}`
        : 'Kliknij kafelek pliku, aby filtrować komentarze.';
    clearCommentFilterButton.hidden = !commentFileFilter;

    if (visibleComments.length === 0) {
        list.innerHTML = `<p style="color: #666; font-style: italic; padding: 10px;">${commentFileFilter ? 'Brak komentarzy dla tego pliku.' : 'Brak komentarzy.'}</p>`;
        return;
    }

    const isAdmin = sessionStorage.getItem('magazyn_mode') === 'admin';
    list.innerHTML = visibleComments.map(({ comment: c, index: commentIndex }) => {
        const deleteButton = isAdmin
            ? `<button type="button" class="comment-delete-button" data-comment-index="${commentIndex}" data-comment-id="${escapeHtml(c.id || '')}" title="Usuń komentarz">🗑️</button>`
            : '';
        return `
        <div class="comment-box">
            <span class="c-meta">👤 <strong>${escapeHtml(c.author)}</strong> (${escapeHtml(c.date)})</span>
            <p class="c-text">${escapeHtml(c.text)}</p>
            ${c.file_ref ? `<button type="button" class="c-ref comment-file-link" data-file-name="${escapeHtml(c.file_ref)}">📎 Dotyczy pliku: <em>${escapeHtml(c.file_ref)}</em></button>` : ''}
            ${deleteButton}
        </div>
    `;
    }).join('');
}

document.getElementById('commentsList').addEventListener('click', event => {
    const deleteButton = event.target.closest('.comment-delete-button');
    if (deleteButton) {
        deleteComment(deleteButton.dataset.commentId, Number(deleteButton.dataset.commentIndex));
        return;
    }

    const link = event.target.closest('.comment-file-link');
    if (!link) return;
    const fileName = link.dataset.fileName;
    const file = storedFiles.find(item => item.name === fileName);
    if (!file) {
        showAlert(`⚠️ Plik „${fileName}” nie jest już dostępny.`, true);
        return;
    }

    currentFolderPath = file.folder_path || '';
    currentCategory = 'all';
    fileSearchQuery = '';
    fileSearchInput.value = '';
    renderFolderList();
    renderFiles(storedFiles);
    document.querySelectorAll('.category-filter-btn').forEach(button => button.classList.remove('active'));
    document.querySelector('.category-filter-btn[data-category="all"]')?.classList.add('active');
    requestAnimationFrame(() => {
        const card = [...document.querySelectorAll('.file-card')].find(item =>
            item.dataset.fileId === file.id
        );
        if (!card) return;
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.add('comment-highlight');
        setTimeout(() => card.classList.remove('comment-highlight'), 2200);
    });
});

async function deleteComment(commentId, commentIndex) {
    if (!confirm('Czy na pewno chcesz usunąć ten komentarz?')) return;
    const password = sessionStorage.getItem('upload_pass') || '';
    if (!password) {
        showAlert('⚠️ Zaloguj się ponownie jako administrator.', true);
        return;
    }

    try {
        const res = await fetch('/api/delete-comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: commentId || null, index: commentIndex, password })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'success') {
            showAlert(`⚠️ ${data.error || 'Nie udało się usunąć komentarza.'}`, true);
            return;
        }
        showAlert('🗑️ Usunięto komentarz.', false);
        await loadData();
    } catch (err) {
        showAlert('⚠️ Błąd połączenia podczas usuwania komentarza.', true);
    }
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
    const totalParts = fileList.reduce(
        (total, file) => total + Math.max(1, Math.ceil(file.size / CHUNK_SIZE)),
        0
    );
    const needsTelegramCooldown = totalParts > 10;
    let attemptedParts = 0;

    loading.style.display = 'flex';
    uploadProgressWrapper.style.display = 'block';
    uploadDelayNotice.style.display = needsTelegramCooldown ? 'block' : 'none';
    let successCount = 0;
    let lastError = '';

    for (let i = 0; i < totalFiles; i++) {
        const currentFile = fileList[i];
        const totalChunks = Math.max(1, Math.ceil(currentFile.size / CHUNK_SIZE));
        const fileUuid = crypto.randomUUID();
        let fileFailed = false;

        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
            if (needsTelegramCooldown && attemptedParts >= 10) {
                const cooldown = getTelegramCooldownMs(attemptedParts);
                await waitForTelegramCooldown(cooldown, attemptedParts + 1);
            }
            attemptedParts++;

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
            formData.append('private', privateUploadInput.checked ? 'true' : 'false');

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
    uploadDelayNotice.style.display = 'none';
    fileInput.value = '';

    if (successCount > 0) {
        showAlert(`🚀 Sukces! Przesłano do chmury Telegram plików: ${successCount}.` + (lastError ? ` (Uwaga: ${lastError})` : ''), false);
        loadData();
    } else {
        showAlert(`⚠️ Nie udało się wysłać plików: ${lastError}`, true);
    }
}

function getTelegramCooldownMs(completedUploads) {
    return Math.min(
        TELEGRAM_UPLOAD_COOLDOWN_START_MS +
            Math.max(0, completedUploads - 10) * TELEGRAM_UPLOAD_COOLDOWN_INCREMENT_MS,
        TELEGRAM_UPLOAD_COOLDOWN_MAX_MS
    );
}

function waitForTelegramCooldown(cooldownMs, nextUploadNumber) {
    const endTime = Date.now() + cooldownMs;
    return new Promise(resolve => {
        const updateCountdown = () => {
            const remainingMs = endTime - Date.now();
            if (remainingMs <= 0) {
                resolve();
                return;
            }
            loadingText.innerText = `Przerwa dla limitu Telegrama — wysyłka ${nextUploadNumber} za ${(remainingMs / 1000).toFixed(1)} s...`;
            setTimeout(updateCountdown, Math.min(200, remainingMs));
        };
        updateCountdown();
    });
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
        const matchesSearch = !fileSearchQuery || (card.dataset.searchText || '').includes(fileSearchQuery);
        if (inFolder && inCategory && matchesSearch) {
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
