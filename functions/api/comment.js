export async function onRequestPost(context) {
    const { request, env } = context;
    const body = await request.json();

    const text = (body.text || '').trim();
    if (!text) {
        return new Response(JSON.stringify({ status: 'error' }), { status: 400 });
    }

    const author = (body.author || '').trim().slice(0, 30) || 'Anonim';
    const file_ref = (body.file_ref || '').trim();

    const commentsRaw = await env.MAGAZYN_KV.get('comments_db');
    const comments = commentsRaw ? JSON.parse(commentsRaw) : [];

    const now = new Date().toLocaleString('pl-PL', {
        timeZone: 'Europe/Warsaw',
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    }).replace(',', '');

    comments.push({
        id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        author,
        text,
        file_ref,
        date: now
    });
    await env.MAGAZYN_KV.put('comments_db', JSON.stringify(comments));

    return new Response(JSON.stringify({ status: 'success' }), {
        headers: { 'Content-Type': 'application/json' }
    });
}
