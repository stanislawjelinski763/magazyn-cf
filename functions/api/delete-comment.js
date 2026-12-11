export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const password = typeof body.password === 'string' ? body.password.trim() : '';
        const commentId = body.id;
        const commentIndex = Number.isInteger(body.index) ? body.index : -1;

        if (!password || password !== env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowe hasło administratora!' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        if (!commentId && commentIndex < 0) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nie wskazano komentarza.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const commentsRaw = await env.MAGAZYN_KV.get('comments_db');
        const comments = commentsRaw ? JSON.parse(commentsRaw) : [];
        const index = commentId
            ? comments.findIndex(comment => comment.id === commentId)
            : commentIndex;
        if (index === -1) {
            return new Response(JSON.stringify({ status: 'error', error: 'Nie znaleziono komentarza.' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        comments.splice(index, 1);
        await env.MAGAZYN_KV.put('comments_db', JSON.stringify(comments));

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
