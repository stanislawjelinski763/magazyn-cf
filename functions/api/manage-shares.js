function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
}

function getShareId(share) {
    return share.id || (typeof share.tokenHash === 'string' ? share.tokenHash.slice(0, 12) : '');
}

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = typeof body.password === 'string' ? body.password.trim() : '';
        const action = body.action;
        if (!password || password !== env.UPLOAD_PASSWORD) {
            return jsonResponse({ status: 'error', error: 'Nieprawidłowe hasło administratora.' }, 401);
        }
        if (!['list', 'revoke'].includes(action)) {
            return jsonResponse({ status: 'error', error: 'Nieprawidłowa operacja.' }, 400);
        }

        const [sharesRaw, filesRaw] = await Promise.all([
            env.MAGAZYN_KV.get('shares_db'),
            env.MAGAZYN_KV.get('files_db')
        ]);
        const shares = sharesRaw ? JSON.parse(sharesRaw) : {};
        const files = filesRaw ? JSON.parse(filesRaw) : [];

        if (action === 'list') {
            const activeShares = Object.entries(shares).flatMap(([fileId, records]) => {
                if (!Array.isArray(records)) return [];
                const file = files.find(item => item.id === fileId);
                if (!file || !file.private) return [];
                return records
                    .filter(share => Date.parse(share.expiresAt) > Date.now())
                    .map(share => ({
                        id: getShareId(share),
                        fileId,
                        fileName: file.name,
                        expiresAt: share.expiresAt
                    }));
            }).sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt));
            return jsonResponse({ status: 'success', shares: activeShares });
        }

        const fileId = body.fileId;
        const shareId = body.shareId;
        if (typeof fileId !== 'string' || typeof shareId !== 'string' || !shareId) {
            return jsonResponse({ status: 'error', error: 'Nie wskazano linku do unieważnienia.' }, 400);
        }
        const records = Array.isArray(shares[fileId]) ? shares[fileId] : [];
        const remaining = records.filter(share =>
            getShareId(share) !== shareId && Date.parse(share.expiresAt) > Date.now()
        );
        if (remaining.length === records.length) {
            return jsonResponse({ status: 'error', error: 'Link już wygasł lub nie istnieje.' }, 404);
        }

        if (remaining.length) shares[fileId] = remaining;
        else delete shares[fileId];
        await env.MAGAZYN_KV.put('shares_db', JSON.stringify(shares));
        return jsonResponse({ status: 'success' });
    } catch (err) {
        return jsonResponse({ status: 'error', error: err.message }, 500);
    }
}
