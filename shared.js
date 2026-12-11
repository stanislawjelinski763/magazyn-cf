const params = new URLSearchParams(window.location.search);
const fileId = params.get('id');
const shareCode = params.get('code');
const statusMessage = document.getElementById('sharedFileStatus');
const details = document.getElementById('sharedFileDetails');
const fileNameLabel = document.getElementById('sharedFileName');
const fileSizeLabel = document.getElementById('sharedFileSize');
const expiryLabel = document.getElementById('sharedFileExpiry');
const downloadButton = document.getElementById('sharedFileDownload');
const progressMessage = document.getElementById('sharedFileProgress');
let sharedFile = null;

function formatBytes(bytes) {
    if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`;
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(2)} KB`;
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

    try {
        for (let part = 0; part < sharedFile.partsCount; part++) {
            progressMessage.innerText = sharedFile.partsCount > 1
                ? `Pobieram część ${part + 1} z ${sharedFile.partsCount}...`
                : 'Pobieram plik...';
            const query = new URLSearchParams({ share: shareCode, part: String(part) });
            const response = await fetch(`/api/file/${encodeURIComponent(fileId)}?${query}`);
            if (!response.ok) throw new Error('Dostęp wygasł lub plik nie jest już dostępny.');
            chunks.push(await response.blob());
        }

        const objectUrl = URL.createObjectURL(new Blob(chunks));
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = sharedFile.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
        progressMessage.innerText = 'Pobieranie rozpoczęte.';
    } catch (err) {
        progressMessage.innerText = err.message;
    } finally {
        downloadButton.disabled = false;
    }
});

loadSharedFile();
