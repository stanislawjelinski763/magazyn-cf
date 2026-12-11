export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const formData = await request.formData();
        const password = formData.get('password');
        const file = formData.get('file');
        const fileUuid = formData.get('file_uuid') || crypto.randomUUID();
        const originalName = formData.get('original_name') || (file ? file.name : 'plik');
        const originalSize = parseInt(formData.get('original_size') || (file ? file.size : 0), 10);
        const chunkIndex = parseInt(formData.get('chunk_index') || '0', 10);
        const totalChunks = parseInt(formData.get('total_chunks') || '1', 10);
        const folderPath = formData.get('folder_path') || '';
        const isPrivate = formData.get('private') === 'true';

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowe hasło dostępu!' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        if (!file || typeof file === 'string') {
            return new Response(JSON.stringify({ status: 'error', error: 'Nie przesłano pliku.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        if (typeof folderPath !== 'string' || (folderPath && (
            folderPath.length > 500 ||
            folderPath.split('/').some(part => !part || part === '.' || part === '..' || part.length > 80 || /[\\\u0000-\u001f]/.test(part))
        ))) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowa ścieżka folderu.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        if (folderPath) {
            const foldersRaw = await env.MAGAZYN_KV.get('folders_db');
            const folders = foldersRaw ? JSON.parse(foldersRaw) : [];
            if (!folders.includes(folderPath)) {
                return new Response(JSON.stringify({ status: 'error', error: 'Wybrany folder nie istnieje.' }), {
                    status: 404,
                    headers: { 'Content-Type': 'application/json' }
                });
            }
        }

        const apiBase = 'https://' + 'api.telegram.org/bot' + env.TELEGRAM_TOKEN;

        const tgForm = new FormData();
        tgForm.append('chat_id', env.TELEGRAM_CHAT_ID);
        tgForm.append('document', file, file.name);

        const tgRes = await fetch(apiBase + '/sendDocument', {
            method: 'POST',
            body: tgForm
        });

        const tgData = await tgRes.json();
        if (!tgData.ok) {
            return new Response(JSON.stringify({ status: 'error', error: `Telegram API: ${tgData.description}` }), {
                status: 502,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const msg = tgData.result;
        const messageId = msg.message_id || null;
        let fileId = '';
        if (msg.document) fileId = msg.document.file_id;
        else if (msg.photo) fileId = msg.photo[msg.photo.length - 1].file_id;
        else if (msg.video) fileId = msg.video.file_id;
        else if (msg.audio) fileId = msg.audio.file_id;
        else if (msg.animation) fileId = msg.animation.file_id;
        else if (msg.voice) fileId = msg.voice.file_id;

        if (!fileId) {
            return new Response(JSON.stringify({ status: 'error', error: 'Brak file_id w odpowiedzi Telegrama.' }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const filesRaw = await env.MAGAZYN_KV.get('files_db');
        const files = filesRaw ? JSON.parse(filesRaw) : [];

        let existingRecord = files.find(f => f.id === fileUuid);

                if (existingRecord) {
            if (!Array.isArray(existingRecord.parts)) {
                existingRecord.parts = existingRecord.tg_file_id ? [existingRecord.tg_file_id] : [];
            }
            if (!Array.isArray(existingRecord.tg_message_ids)) {
                existingRecord.tg_message_ids = [];
            }
            existingRecord.parts[chunkIndex] = fileId;
            existingRecord.tg_message_ids[chunkIndex] = messageId;
            existingRecord.folder_path = folderPath;
            existingRecord.private = isPrivate;
        } else {
            const now = new Date().toLocaleString('pl-PL', {
                timeZone: 'Europe/Warsaw',
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }).replace(',', '');

            const partsArray = new Array(totalChunks).fill(null);
            partsArray[chunkIndex] = fileId;

            const msgIdsArray = new Array(totalChunks).fill(null);
            msgIdsArray[chunkIndex] = messageId;

            files.push({
                id: fileUuid,
                tg_file_id: fileId,
                parts: partsArray,
                tg_message_ids: msgIdsArray,
                name: originalName,
                size: originalSize,
                date: now,
                uploaded_at: new Date().toISOString(),
                folder_path: folderPath,
                private: isPrivate
            });
        }


        await env.MAGAZYN_KV.put('files_db', JSON.stringify(files));

        return new Response(JSON.stringify({ status: 'success', chunk: chunkIndex }), {
            headers: { 'Content-Type': 'application/json' }
        });

    } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
