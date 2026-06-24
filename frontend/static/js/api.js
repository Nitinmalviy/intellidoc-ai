/**
 * IntelliDoc — FastAPI client (connects frontend to backend API on port 8001)
 */
const IntelliDocAPI = (() => {
    const baseUrl = (window.INTELLIDOC_API_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');

    async function request(path, options = {}) {
        const url = `${baseUrl}${path}`;
        const response = await fetch(url, options);
        if (!response.ok) {
            const err = await response.json().catch(() => ({ detail: response.statusText }));
            throw new Error(err.detail || err.error || `API error ${response.status}`);
        }
        return response.json();
    }

    return {
        baseUrl,
        health: () => request('/health'),
        summarize: (text) => request('/api/summarize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        }),
        keywords: (text) => request('/api/keywords', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        }),
        sentiment: (text) => request('/api/sentiment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        }),
        classify: (text) => request('/api/classify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        }),
        entities: (text) => request('/api/entities', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        }),
        analyze: (text) => request('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        }),
        qa: (context, question) => request('/api/qa', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ context, question }),
        }),
        extractText: (file) => {
            const form = new FormData();
            form.append('file', file);
            return request('/api/extract-text', { method: 'POST', body: form });
        },
    };
})();

document.addEventListener('DOMContentLoaded', async () => {
    const badge = document.getElementById('api-status-badge');
    if (!badge) return;
    try {
        await IntelliDocAPI.health();
        badge.textContent = 'API online';
        badge.classList.add('api-online');
    } catch {
        badge.textContent = 'API offline';
        badge.classList.add('api-offline');
    }
});
