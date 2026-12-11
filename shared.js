const params = new URLSearchParams(window.location.search);
const fileId = params.get('id');
const shareCode = params.get('code');
const statusMessage = document.getElementById('sharedFileStatus');
const details = document.getElementById('sharedFileDetails');
const fileNameLabel = document.getElementById('sharedFileName');
const fileSizeLabel = document.getElementById('sharedFileSize');
const expiryLabel = document.getElementById('sharedFileExpiry');
const downloadButton = document.getElementById('sharedFileDownload');
const progressBar = document.getElementById('sharedFileProgressBar');
const progressMessage = document.getElementById('sharedFileProgress');
let sharedFile = null;

function formatBytes(bytes) {
    if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`;
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(2)} KB`;
}

async function readResponseWithProgress(response, onChunk) {
    if (!response.body) {
        const blob = await response.blob();
        onChunk(blob.size);
        return blob;
    }

    const reader = response.body.getReader();
    const chunks = [];
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            onChunk(value.byteLength);
        }
    } finally {
        reader.releaseLock();
    }
    return new Blob(chunks, { type: response.headers.get('Content-Type') || 'application/octet-stream' });
}

async function loadSharedFile() {
    if (!fileId || !shareCode) {
        statusMessage.innerText = 'Link jest nieprawidłowy lub wygasł.';
        return;
    }

    try {
        const query = new URLSearchParams({ id: fileId, code: shareCode });
        const response = await fetch(`/api/shared-file?${query}`);
        const data = await response.json();
        if (!response.ok || data.status !== 'success') {
            statusMessage.innerText = data.error || 'Link jest nieprawidłowy lub wygasł.';
            return;
        }

        sharedFile = data.file;
        fileNameLabel.innerText = sharedFile.name;
        fileSizeLabel.innerText = `Rozmiar: ${formatBytes(sharedFile.size)}`;
        expiryLabel.innerText = `Link ważny do: ${new Date(data.expiresAt).toLocaleString('pl-PL')}`;
        statusMessage.innerText = 'Ten plik został udostępniony bez logowania.';
        details.hidden = false;
    } catch (err) {
        statusMessage.innerText = 'Nie udało się sprawdzić linku. Spróbuj ponownie później.';
    }
}

downloadButton.addEventListener('click', async () => {
    if (!sharedFile) return;
    downloadButton.disabled = true;
    const chunks = [];
    let downloadedBytes = 0;
    const totalBytes = Number(sharedFile.size) || 0;
    progressBar.hidden = false;
    progressBar.value = 0;

    try {
        for (let part = 0; part < sharedFile.partsCount; part++) {
            progressMessage.innerText = `Pobieram część ${part + 1} z ${sharedFile.partsCount}...`;
            const query = new URLSearchParams({ share: shareCode, part: String(part) });
            const response = await fetch(`/api/file/${encodeURIComponent(fileId)}?${query}`);
            if (!response.ok) throw new Error('Dostęp wygasł lub plik nie jest już dostępny.');
            const chunk = await readResponseWithProgress(response, byteCount => {
                downloadedBytes += byteCount;
                const percent = totalBytes
                    ? Math.min(99, Math.floor(downloadedBytes / totalBytes * 100))
                    : 0;
                progressBar.value = percent;
                progressMessage.innerText = totalBytes
                    ? `Pobieranie: ${percent}% (${formatBytes(downloadedBytes)} z ${formatBytes(totalBytes)})`
                    : `Pobrano ${formatBytes(downloadedBytes)}...`;
            });
            chunks.push(chunk);
        }

        progressBar.value = 100;
        const objectUrl = URL.createObjectURL(new Blob(chunks));
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = sharedFile.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
        progressMessage.innerText = 'Pobieranie gotowe — 100%.';
    } catch (err) {
        progressMessage.innerText = err.message;
    } finally {
        downloadButton.disabled = false;
    }
});

loadSharedFile();
