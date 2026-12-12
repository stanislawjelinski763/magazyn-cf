function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' }
    });
}

function isValidFolderPath(path) {
    return typeof path === 'string' &&
        path.length <= 500 &&
        (!path || path.split('/').every(part =>
            part && part !== '.' && part !== '..' && part.length <= 80 && !/[\\\u0000-\u001f]/.test(part)
        ));
}

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = typeof body.password === 'string' ? body.password.trim() : '';
        const ids = Array.isArray(body.ids) ? [...new Set(body.ids)] : [];
        const action = body.action;

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return jsonResponse({ status: 'error', error: 'Nieprawidłowe hasło administratora.' }, 401);
        }
        if (ids.length === 0 || ids.length > 100 || ids.some(id => typeof id !== 'string' || !id)) {
            return jsonResponse({ status: 'error', error: 'Zaznacz od 1 do 100 plików.' }, 400);
        }
        if (!['move', 'delete', 'privacy'].includes(action)) {
            return jsonResponse({ status: 'error', error: 'Nieprawidłowa operacja.' }, 400);
        }
        if (action === 'privacy' && typeof body.private !== 'boolean') {
            return jsonResponse({ status: 'error', error: 'Nie wskazano widoczności plików.' }, 400);
        }

        const filesRaw = await env.MAGAZYN_KV.get('files_db');
        const files = filesRaw ? JSON.parse(filesRaw) : [];
        const selectedFiles = files.filter(file => ids.includes(file.id));
        if (selectedFiles.length !== ids.length) {
            return jsonResponse({ status: 'error', error: 'Co najmniej jednego pliku nie ma już w magazynie.' }, 404);
        }

        let changedCount;
        if (action === 'move') {
            const folderPath = body.folderPath;
            if (!isValidFolderPath(folderPath)) {
                return jsonResponse({ status: 'error', error: 'Nieprawidłowa ścieżka folderu.' }, 400);
            }
            if (folderPath) {
                const foldersRaw = await env.MAGAZYN_KV.get('folders_db');
                const folders = foldersRaw ? JSON.parse(foldersRaw) : [];
                if (!folders.includes(folderPath)) {
                    return jsonResponse({ status: 'error', error: 'Folder docelowy nie istnieje.' }, 404);
                }
            }

            for (const file of selectedFiles) file.folder_path = folderPath;
            await env.MAGAZYN_KV.put('files_db', JSON.stringify(files));
        } else if (action === 'delete') {
            const apiBase = 'https://' + 'api.telegram.org/bot' + env.TELEGRAM_TOKEN;
            for (const file of selectedFiles) {
                if (!Array.isArray(file.tg_message_ids)) continue;
                for (const messageId of file.tg_message_ids) {
                    if (!messageId) continue;
                    await fetch(apiBase + '/deleteMessage', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, message_id: messageId })
                    }).catch(() => {});
                }
            }

            const remainingFiles = files.filter(file => !ids.includes(file.id));
            await env.MAGAZYN_KV.put('files_db', JSON.stringify(remainingFiles));
        } else {
            const changedFileIds = [];
            for (const file of selectedFiles) {
                if (Boolean(file.private) === body.private) continue;
                file.private = body.private;
                changedFileIds.push(file.id);
            }
            changedCount = changedFileIds.length;

            if (changedFileIds.length) {
                const sharesRaw = await env.MAGAZYN_KV.get('shares_db');
                const shares = sharesRaw ? JSON.parse(sharesRaw) : {};
                for (const fileId of changedFileIds) delete shares[fileId];
                await env.MAGAZYN_KV.put('shares_db', JSON.stringify(shares));
                await env.MAGAZYN_KV.put('files_db', JSON.stringify(files));
            }
        }

        return jsonResponse({
            status: 'success',
            affectedCount: selectedFiles.length,
            ...(action === 'privacy' ? { changedCount } : {})
        });
    } catch (err) {
        return jsonResponse({ status: 'error', error: err.message }, 500);
    }
}
