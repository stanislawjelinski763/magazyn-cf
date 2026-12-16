function getMimeType(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const types = {
        'mp4': 'video/mp4',
        'webm': 'video/webm',
        'ogg': 'video/ogg',
        'mov': 'video/quicktime',
        'mp3': 'audio/mpeg',
        'wav': 'audio/wav',
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp',
        'pdf': 'application/pdf',
        'vtt': 'text/vtt'
    };
    return types[ext] || 'application/octet-stream';
}

async function hashShareCode(code) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function onRequestGet(context) {
    const { request, params, env } = context;
    const fileUuid = params.id;
    const url = new URL(request.url);
    const partIndex = parseInt(url.searchParams.get('part') || '0', 10);

    const filesRaw = await env.MAGAZYN_KV.get('files_db');
    const files = filesRaw ? JSON.parse(filesRaw) : [];
    const fileRecord = files.find(f => f.id === fileUuid);

    if (!fileRecord) {
        return new Response('Nie znaleziono pliku', { status: 404 });
    }
    if (fileRecord.private) {
        const password = request.headers.get('X-Upload-Password');
        let isAuthorized = password === env.UPLOAD_PASSWORD;
        const shareCode = url.searchParams.get('share');
        if (!isAuthorized && shareCode) {
            const sharesRaw = await env.MAGAZYN_KV.get('shares_db');
            const shares = sharesRaw ? JSON.parse(sharesRaw) : {};
            const tokenHash = await hashShareCode(shareCode);
            isAuthorized = Array.isArray(shares[fileUuid]) && shares[fileUuid].some(share =>
                share.tokenHash === tokenHash && Date.parse(share.expiresAt) > Date.now()
            );
        }
        if (!isAuthorized) {
            return new Response('Plik dostępny tylko dla administratora', { status: 403 });
        }
    }

    let targetTgFileId = fileRecord.tg_file_id;
    if (Array.isArray(fileRecord.parts) && fileRecord.parts[partIndex]) {
        targetTgFileId = fileRecord.parts[partIndex];
    }

    if (!targetTgFileId) {
        return new Response('Nie znaleziono wskazanej części pliku', { status: 404 });
    }

    const apiBase = 'https://' + 'api.telegram.org/bot' + env.TELEGRAM_TOKEN;
    const fileBase = 'https://' + 'api.telegram.org/file/bot' + env.TELEGRAM_TOKEN;

    const infoRes = await fetch(apiBase + '/getFile?file_id=' + targetTgFileId);
    const infoData = await infoRes.json();

    if (!infoData.ok) {
        return new Response('Błąd pobierania z Telegrama: ' + (infoData.description || ''), { status: 502 });
    }

    const tgFileUrl = fileBase + '/' + infoData.result.file_path;

    const fetchHeaders = new Headers();
    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) {
        fetchHeaders.set('Range', rangeHeader);
    }

    const fileResponse = await fetch(tgFileUrl, { headers: fetchHeaders });

    const headers = new Headers(fileResponse.headers);
    headers.set('Content-Type', getMimeType(fileRecord.name));
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Disposition', `inline; filename="${encodeURIComponent(fileRecord.name)}"`);
    if (fileRecord.private) headers.set('Cache-Control', 'private, no-store');

    return new Response(fileResponse.body, {
        status: fileResponse.status,
        headers
    });
}
