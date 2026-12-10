export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = (body.password || '').trim();

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowe hasło administratora!' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const filesRaw = await env.MAGAZYN_KV.get('files_db');
        const files = filesRaw ? JSON.parse(filesRaw) : [];
        const apiBase = 'https://' + 'api.telegram.org/bot' + env.TELEGRAM_TOKEN;

        for (const file of files) {
            if (!Array.isArray(file.tg_message_ids)) continue;

            for (const msgId of file.tg_message_ids) {
                if (!msgId) continue;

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

        await env.MAGAZYN_KV.put('files_db', '[]');

        return new Response(JSON.stringify({ status: 'success', deletedCount: files.length }), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
