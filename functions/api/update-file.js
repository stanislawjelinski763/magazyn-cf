export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = typeof body.password === 'string' ? body.password.trim() : '';
        const fileId = body.id;
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const description = typeof body.description === 'string'
            ? body.description.trim().slice(0, 500)
            : '';
        const updatePinned = typeof body.pinned === 'boolean';
        const updatePrivate = typeof body.private === 'boolean';
        const updateFolder = body.folder_path !== undefined;

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowe hasło administratora!' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        if (!fileId) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nie wskazano pliku.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        if (body.name !== undefined && (!name || name.length > 120 || /[\\/\u0000-\u001f]/.test(name))) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nazwa pliku jest nieprawidłowa.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        if (updateFolder && (
            typeof body.folder_path !== 'string' ||
            body.folder_path.length > 500 ||
            (body.folder_path && body.folder_path.split('/').some(part =>
                !part || part === '.' || part === '..' || part.length > 80 || /[\\\u0000-\u001f]/.test(part)
            ))
        )) {
            return new Response(JSON.stringify({ status: 'error', error: 'Ścieżka folderu jest nieprawidłowa.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const filesRaw = await env.MAGAZYN_KV.get('files_db');
        const files = filesRaw ? JSON.parse(filesRaw) : [];
        const file = files.find(item => item.id === fileId);
        if (!file) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nie znaleziono pliku.' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        if (updateFolder && body.folder_path) {
            const foldersRaw = await env.MAGAZYN_KV.get('folders_db');
            const folders = foldersRaw ? JSON.parse(foldersRaw) : [];
            if (!folders.includes(body.folder_path)) {
                return new Response(JSON.stringify({ status: 'error', error: 'Folder docelowy nie istnieje.' }), {
                    status: 404,
                    headers: { 'Content-Type': 'application/json' }
                });
            }
        }

        if (body.name !== undefined) file.name = name;
        if (body.description !== undefined) file.description = description;
        if (updateFolder) file.folder_path = body.folder_path;
        if (updatePinned) {
            if (body.pinned) {
                const pinnedCount = files.filter(item => item.pinned && item.id !== fileId).length;
                if (pinnedCount >= 3) {
                    return new Response(JSON.stringify({ status: 'error', error: 'Można przypiąć maksymalnie 3 pliki.' }), {
                        status: 409,
                        headers: { 'Content-Type': 'application/json' }
                    });
                }
                file.pinned = true;
            } else {
                file.pinned = false;
            }
        }
        if (updatePrivate && file.private !== body.private) {
            file.private = body.private;
            const sharesRaw = await env.MAGAZYN_KV.get('shares_db');
            const shares = sharesRaw ? JSON.parse(sharesRaw) : {};
            delete shares[fileId];
            await env.MAGAZYN_KV.put('shares_db', JSON.stringify(shares));
        }
        await env.MAGAZYN_KV.put('files_db', JSON.stringify(files));

        return new Response(JSON.stringify({ status: 'success' }), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
