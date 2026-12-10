export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = (body.password || '').trim();
        const fileUuid = body.id;

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Brak uprawnień administratora!' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const filesRaw = await env.MAGAZYN_KV.get('files_db');
        const files = filesRaw ? JSON.parse(filesRaw) : [];
        const fileIndex = files.findIndex(f => f.id === fileUuid);

        if (fileIndex === -1) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nie znaleziono pliku w bazie.' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const fileRecord = files[fileIndex];

        // Próba usunięcia wiadomości z kanału Telegram (jeśli plik ma zapisane message_id)
        if (Array.isArray(fileRecord.tg_message_ids) && fileRecord.tg_message_ids.length > 0) {
            const apiBase = 'https://' + 'api.telegram.org/bot' + env.TELEGRAM_TOKEN;
            for (const msgId of fileRecord.tg_message_ids) {
                if (msgId) {
                    await fetch(apiBase + '/deleteMessage', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            chat_id: env.TELEGRAM_CHAT_ID,
                            message_id: msgId
                        })
                    }).catch(() => {});
                }
            }
        }

        // Usuwamy plik z bazy Cloudflare KV
        files.splice(fileIndex, 1);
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
