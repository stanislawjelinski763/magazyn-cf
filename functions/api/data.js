export async function onRequestGet(context) {
    const { env } = context;
    const filesRaw = await env.MAGAZYN_KV.get('files_db');
    const commentsRaw = await env.MAGAZYN_KV.get('comments_db');

    return new Response(JSON.stringify({
        files: filesRaw ? JSON.parse(filesRaw) : [],
        comments: commentsRaw ? JSON.parse(commentsRaw) : []
    }), {
        headers: { 'Content-Type': 'application/json' }
    });
}
