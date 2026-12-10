export async function onRequestPost(context) {
    const { request, env } = context;
    try {
        const body = await request.json();
        const password = (body.password || '').trim();

        if (password && password === env.UPLOAD_PASSWORD) {
            return new Response(JSON.stringify({ status: 'success' }), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        return new Response(JSON.stringify({ status: 'error', error: 'Nieprawidłowe hasło!' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (err) {
        return new Response(JSON.stringify({ status: 'error', error: 'Błąd żądania' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
