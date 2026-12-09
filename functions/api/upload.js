export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const formData = await request.formData();
        const password = formData.get('password');
        const file = formData.get('file');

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

        const now = new Date().toLocaleString('pl-PL', {
            timeZone: 'Europe/Warsaw',
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        }).replace(',', '');

        files.push({
            id: crypto.randomUUID(),
            tg_file_id: fileId,
            name: file.name,
            size: file.size,
            date: now
        });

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
