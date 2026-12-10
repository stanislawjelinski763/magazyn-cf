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
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const parentPath = body.parentPath || '';

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowe hasło administratora!' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        if (!name || name.length > 80 || name === '.' || name === '..' || /[\/\\\u0000-\u001f]/.test(name)) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nazwa folderu jest nieprawidłowa.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        if (!isValidFolderPath(parentPath)) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowa ścieżka folderu nadrzędnego.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const foldersRaw = await env.MAGAZYN_KV.get('folders_db');
        const folders = foldersRaw ? JSON.parse(foldersRaw) : [];
        if (!Array.isArray(folders)) {
            throw new Error('Nieprawidłowe dane folderów w bazie.');
        }

        if (parentPath && !folders.includes(parentPath)) {
            return new Response(JSON.stringify({ status: 'error', error: 'Folder nadrzędny nie istnieje.' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const path = parentPath ? `${parentPath}/${name}` : name;
        if (path.length > 500) {
            return new Response(JSON.stringify({ status: 'error', error: 'Ścieżka folderu jest zbyt długa.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        if (folders.includes(path)) {
            return new Response(JSON.stringify({ status: 'error', error: 'Taki folder już istnieje.' }), {
                status: 409,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        folders.push(path);
        await env.MAGAZYN_KV.put('folders_db', JSON.stringify(folders));

        return new Response(JSON.stringify({ status: 'success', path }), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
