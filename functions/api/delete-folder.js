function isValidFolderPath(path) {
    return typeof path === 'string' &&
        path.length > 0 &&
        path.length <= 500 &&
        path.split('/').every(part =>
            part && part !== '.' && part !== '..' && part.length <= 80 && !/[\\\u0000-\u001f]/.test(part)
        );
}

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = typeof body.password === 'string' ? body.password.trim() : '';
        const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword.trim() : '';
        const folderPath = body.path;

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowe hasło administratora!' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        if (!isValidFolderPath(folderPath)) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowa ścieżka folderu.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const foldersRaw = await env.MAGAZYN_KV.get('folders_db');
        const filesRaw = await env.MAGAZYN_KV.get('files_db');
        const folders = foldersRaw ? JSON.parse(foldersRaw) : [];
        const files = filesRaw ? JSON.parse(filesRaw) : [];
        if (!Array.isArray(folders) || !Array.isArray(files)) {
            throw new Error('Nieprawidłowe dane plików lub folderów w bazie.');
        }

        if (!folders.includes(folderPath)) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nie znaleziono folderu.' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const folderPrefix = `${folderPath}/`;
        const filesToDelete = files.filter(file => {
            const fileFolderPath = typeof file.folder_path === 'string' ? file.folder_path : '';
            return fileFolderPath === folderPath || fileFolderPath.startsWith(folderPrefix);
        });

        if (filesToDelete.length > 0 && confirmPassword !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Ponownie wpisz prawidłowe hasło, aby usunąć pliki.' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const apiBase = 'https://' + 'api.telegram.org/bot' + env.TELEGRAM_TOKEN;
        for (const file of filesToDelete) {
            if (!Array.isArray(file.tg_message_ids)) continue;

            for (const messageId of file.tg_message_ids) {
                if (!messageId) continue;

                await fetch(apiBase + '/deleteMessage', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        chat_id: env.TELEGRAM_CHAT_ID,
                        message_id: messageId
                    })
                }).catch(() => {});
            }
        }

        const remainingFiles = files.filter(file => !filesToDelete.includes(file));
        const remainingFolders = folders.filter(path =>
            path !== folderPath && !path.startsWith(folderPrefix)
        );
        await env.MAGAZYN_KV.put('files_db', JSON.stringify(remainingFiles));
        await env.MAGAZYN_KV.put('folders_db', JSON.stringify(remainingFolders));

        return new Response(JSON.stringify({
            status: 'success',
            deletedCount: filesToDelete.length,
            deletedFolderCount: folders.length - remainingFolders.length
        }), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
