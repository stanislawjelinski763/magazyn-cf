export async function onRequestGet(context) {
    const { env } = context;
    const filesRaw = await env.MAGAZYN_KV.get('files_db');
    const commentsRaw = await env.MAGAZYN_KV.get('comments_db');
    const foldersRaw = await env.MAGAZYN_KV.get('folders_db');

    return new Response(JSON.stringify({
        files: filesRaw ? JSON.parse(filesRaw) : [],
        comments: commentsRaw ? JSON.parse(commentsRaw) : [],
        folders: foldersRaw ? JSON.parse(foldersRaw) : []
    }), {
        headers: { 'Content-Type': 'application/json' }
    });
}
