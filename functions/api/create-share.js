function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
}

async function hashCode(code) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function createAccessCode() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = typeof body.password === 'string' ? body.password.trim() : '';
        const fileId = body.id;
        const expiresInDays = Number(body.expiresInDays);

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return jsonResponse({ status: 'error', error: 'Nieprawidłowe hasło administratora.' }, 401);
        }
        if (![1, 7, 30, 90].includes(expiresInDays)) {
            return jsonResponse({ status: 'error', error: 'Nieprawidłowy termin ważności linku.' }, 400);
        }

        const filesRaw = await env.MAGAZYN_KV.get('files_db');
        const files = filesRaw ? JSON.parse(filesRaw) : [];
        const file = files.find(item => item.id === fileId);
        if (!file) return jsonResponse({ status: 'error', error: 'Nie znaleziono pliku.' }, 404);
        if (!file.private) {
            return jsonResponse({ status: 'error', error: 'Linki z kodem można tworzyć tylko dla plików prywatnych.' }, 400);
        }

        const code = createAccessCode();
        const tokenHash = await hashCode(code);
        const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
        const sharesRaw = await env.MAGAZYN_KV.get('shares_db');
        const shares = sharesRaw ? JSON.parse(sharesRaw) : {};
        const activeShares = Array.isArray(shares[fileId])
            ? shares[fileId].filter(share => Date.parse(share.expiresAt) > Date.now())
            : [];
        activeShares.push({ id: crypto.randomUUID(), tokenHash, expiresAt });
        shares[fileId] = activeShares;
        await env.MAGAZYN_KV.put('shares_db', JSON.stringify(shares));

        const shareUrl = new URL('/shared.html', request.url);
        shareUrl.searchParams.set('id', fileId);
        shareUrl.searchParams.set('code', code);

        return jsonResponse({ status: 'success', url: shareUrl.href, expiresAt });
    } catch (err) {
        return jsonResponse({ status: 'error', error: err.message }, 500);
    }
}
