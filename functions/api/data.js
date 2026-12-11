export async function onRequestGet(context) {
    const { request, env } = context;
    const filesRaw = await env.MAGAZYN_KV.get('files_db');
    const commentsRaw = await env.MAGAZYN_KV.get('comments_db');
    const foldersRaw = await env.MAGAZYN_KV.get('folders_db');

    return new Response(JSON.stringify({
        files: (filesRaw ? JSON.parse(filesRaw) : []).filter(file =>
            !file.private ||
            request.headers.get('X-Upload-Password') === env.UPLOAD_PASSWORD
        ),
        comments: commentsRaw ? JSON.parse(commentsRaw) : [],
        folders: foldersRaw ? JSON.parse(foldersRaw) : []
    }), {
        headers: { 'Content-Type': 'application/json' }
    });
}
