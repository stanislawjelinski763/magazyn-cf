async function hashCode(code) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function isValidShare(shares, fileId, code) {
    return Array.isArray(shares[fileId]) && shares[fileId].some(share =>
        share.tokenHash === code && Date.parse(share.expiresAt) > Date.now()
    );
}

export async function onRequestGet(context) {
    const { request, env } = context;
    const url = new URL(request.url);
    const fileId = url.searchParams.get('id');
    const code = url.searchParams.get('code');

    if (!fileId || !code) {
        return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowy link udostępniania.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    try {
        const [filesRaw, sharesRaw] = await Promise.all([
            env.MAGAZYN_KV.get('files_db'),
            env.MAGAZYN_KV.get('shares_db')
        ]);
        const files = filesRaw ? JSON.parse(filesRaw) : [];
        const shares = sharesRaw ? JSON.parse(sharesRaw) : {};
        const file = files.find(item => item.id === fileId);
        const tokenHash = await hashCode(code);

        if (!file || !file.private || !isValidShare(shares, fileId, tokenHash)) {
            return new Response(JSON.stringify({ status: 'error', error: 'Link jest nieprawidłowy lub wygasł.' }), {
                status: 403,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const partsCount = Array.isArray(file.parts) && file.parts.length
            ? file.parts.filter(Boolean).length
            : 1;
        const expiresAt = shares[fileId]
            .find(share => share.tokenHash === tokenHash).expiresAt;

        return new Response(JSON.stringify({
            status: 'success',
            file: { name: file.name, size: file.size, partsCount },
            expiresAt
        }), {
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
