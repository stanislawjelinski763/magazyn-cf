(function (global) {
    'use strict';

    const CODE_EXTENSIONS = new Set([
        'js', 'mjs', 'cjs', 'ts', 'jsx', 'tsx', 'php', 'py',
        'xml', 'css', 'scss', 'yaml', 'yml', 'sql', 'ini', 'conf', 'env', 'sh', 'bash', 'txt'
    ]);
    const BINARY_EXTENSIONS = new Set(['exe', 'msi', 'iso', 'bin', 'dll', 'img', 'dmg', 'apk']);
    const FONT_EXTENSIONS = new Set(['ttf', 'otf', 'woff2', 'woff']);

    const PREVIEW_META = {
        csv: { kind: 'csv', icon: '📊', label: 'Arkusz' },
        tsv: { kind: 'csv', icon: '📊', label: 'Arkusz' },
        md: { kind: 'markdown', icon: '📝', label: 'Markdown' },
        markdown: { kind: 'markdown', icon: '📝', label: 'Markdown' },
        log: { kind: 'log', icon: '📋', label: 'Log' },
        json: { kind: 'json', icon: '🧩', label: 'JSON' },
        html: { kind: 'html', icon: '🌐', label: 'HTML (sandbox)' },
        htm: { kind: 'html', icon: '🌐', label: 'HTML (sandbox)' },
        svg: { kind: 'svg', icon: '📐', label: 'SVG (sandbox)' },
        ico: { kind: 'ico', icon: '🖼️', label: 'Ikona ICO' },
        zip: { kind: 'zip', icon: '🗜️', label: 'Archiwum ZIP' },
        srt: { kind: 'subtitles', icon: '💬', label: 'Napisy SRT' },
        vtt: { kind: 'subtitles', icon: '💬', label: 'Napisy VTT' },
        pdf: { kind: 'pdf', icon: '📕', label: 'PDF' }
    };

    /** Escape HTML special characters including quotes for safe attribute and text output. */
    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /** Return preview descriptor for a filename, or null when unsupported. */
    function getPreviewInfo(filename) {
        const ext = (String(filename || '').split('.').pop() || '').toLowerCase();
        if (PREVIEW_META[ext]) return { ext, ...PREVIEW_META[ext] };
        if (CODE_EXTENSIONS.has(ext)) return { ext, kind: 'code', icon: '💻', label: `${ext.toUpperCase()} Kod` };
        if (BINARY_EXTENSIONS.has(ext)) return { ext, kind: 'binary', icon: '⚙️', label: `${ext.toUpperCase()} Binarny` };
        if (FONT_EXTENSIONS.has(ext)) return { ext, kind: 'font', icon: '🔤', label: `Font ${ext.toUpperCase()}` };
        return null;
    }

    function formatBytes(bytes) {
        const value = Number(bytes) || 0;
        if (value >= 1073741824) return `${(value / 1073741824).toFixed(2)} GB`;
        if (value >= 1048576) return `${(value / 1048576).toFixed(2)} MB`;
        if (value >= 1024) return `${(value / 1024).toFixed(2)} KB`;
        return `${value} B`;
    }

    function copyTextToClipboard(text, button, label = 'Skopiowano!') {
        const originalText = button.dataset.originalText || button.textContent;
        button.dataset.originalText = originalText;

        const finish = () => {
            button.textContent = label;
            clearTimeout(button._copyTimer);
            button._copyTimer = setTimeout(() => {
                button.textContent = originalText;
            }, 1500);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(finish).catch(() => fallbackCopy(text, finish));
        } else {
            fallbackCopy(text, finish);
        }
    }

    function fallbackCopy(text, onDone) {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
        onDone();
    }

    function utf8ToBase64(text) {
        const bytes = new TextEncoder().encode(text);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        return btoa(binary);
    }

    /* ===================== CSV / TSV ===================== */

    function detectCsvDelimiter(text, ext) {
        if (ext === 'tsv') return '\t';
        const sample = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim()).slice(0, 5);
        const candidates = [',', ';', '\t', '|'];
        let best = ',';
        let bestScore = 0;

        for (const delim of candidates) {
            const counts = sample.map(line => parseDelimitedText(line, delim)[0]?.length || 1);
            const first = counts[0];
            if (first > 1 && counts.every(c => c === first) && first > bestScore) {
                bestScore = first;
                best = delim;
            }
        }
        return best;
    }

    function parseDelimitedText(rawText, delimiter) {
        const text = String(rawText || '').replace(/^\uFEFF/, '');
        const rows = [];
        let row = [];
        let field = '';
        let inQuotes = false;

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (inQuotes) {
                if (ch === '"' && text[i + 1] === '"') {
                    field += '"';
                    i++;
                } else if (ch === '"') {
                    inQuotes = false;
                } else {
                    field += ch;
                }
            } else if (ch === '"') {
                inQuotes = true;
            } else if (ch === delimiter) {
                row.push(field);
                field = '';
            } else if (ch === '\r' || ch === '\n') {
                if (ch === '\r' && text[i + 1] === '\n') i++;
                row.push(field);
                rows.push(row);
                row = [];
                field = '';
            } else {
                field += ch;
            }
        }
        if (field.length > 0 || row.length > 0) {
            row.push(field);
            rows.push(row);
        }
        return rows.filter(r => r.some(cell => cell !== ''));
    }

    function renderCsvPreview(toolbar, body, text, ext) {
        const delimiter = detectCsvDelimiter(text, ext);
        const rows = parseDelimitedText(text, delimiter);
        if (rows.length === 0) {
            body.innerHTML = '<div class="preview-empty">(Plik jest pusty)</div>';
            return;
        }

        const headers = rows[0];
        const dataRows = rows.slice(1);
        let sortCol = -1;
        let sortDir = 1;
        let query = '';

        const searchInput = document.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'preview-search-input';
        searchInput.placeholder = 'Filtruj wiersze...';

        const countBadge = document.createElement('span');
        countBadge.className = 'preview-meta-pill';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(text, copyBtn));

        toolbar.append(searchInput, countBadge, copyBtn);

        const wrap = document.createElement('div');
        wrap.className = 'preview-table-wrap';
        const table = document.createElement('table');
        table.className = 'preview-data-table';
        const thead = document.createElement('thead');
        const tbody = document.createElement('tbody');
        table.append(thead, tbody);
        wrap.append(table);
        body.append(wrap);

        const renderTable = () => {
            const filtered = query
                ? dataRows.filter(r => r.some(cell => String(cell).toLocaleLowerCase('pl').includes(query)))
                : [...dataRows];

            if (sortCol >= 0) {
                filtered.sort((a, b) => {
                    const va = String(a[sortCol] ?? '');
                    const vb = String(b[sortCol] ?? '');
                    const na = Number(va.replace(',', '.'));
                    const nb = Number(vb.replace(',', '.'));
                    if (va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)) {
                        return (na - nb) * sortDir;
                    }
                    return va.localeCompare(vb, 'pl', { numeric: true }) * sortDir;
                });
            }

            countBadge.textContent = `${filtered.length} / ${dataRows.length} wierszy`;

            thead.replaceChildren();
            const headRow = document.createElement('tr');
            headers.forEach((h, idx) => {
                const th = document.createElement('th');
                const btn = document.createElement('button');
                btn.type = 'button';
                const marker = sortCol === idx ? (sortDir === 1 ? ' ▲' : ' ▼') : '';
                btn.textContent = `${h || `Kolumna ${idx + 1}`}${marker}`;
                btn.addEventListener('click', () => {
                    if (sortCol === idx) sortDir *= -1;
                    else {
                        sortCol = idx;
                        sortDir = 1;
                    }
                    renderTable();
                });
                th.append(btn);
                headRow.append(th);
            });
            thead.append(headRow);

            tbody.replaceChildren();
            const maxRows = 1000;
            const visible = filtered.slice(0, maxRows);
            const frag = document.createDocumentFragment();
            visible.forEach(r => {
                const tr = document.createElement('tr');
                for (let c = 0; c < headers.length; c++) {
                    const td = document.createElement('td');
                    td.textContent = r[c] ?? '';
                    tr.append(td);
                }
                frag.append(tr);
            });
            tbody.append(frag);
            if (filtered.length > maxRows) {
                const noteRow = document.createElement('tr');
                const noteCell = document.createElement('td');
                noteCell.colSpan = Math.max(1, headers.length);
                noteCell.className = 'preview-table-truncated';
                noteCell.textContent = `Pokazano pierwsze ${maxRows} z ${filtered.length} pasujących wierszy.`;
                noteRow.append(noteCell);
                tbody.append(noteRow);
            }
        };

        searchInput.addEventListener('input', () => {
            query = searchInput.value.trim().toLocaleLowerCase('pl');
            renderTable();
        });
        renderTable();
    }

    /* ===================== MARKDOWN ===================== */

    function formatInlineMarkdown(escapedLine) {
        const codeSpans = [];
        let out = escapedLine.replace(/`([^`]+)`/g, (_, code) => {
            const token = `\u0000CODE${codeSpans.length}\u0000`;
            codeSpans.push(`<code>${code}</code>`);
            return token;
        });

        out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
            return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
        });
        out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>');
        out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');

        return out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)]);
    }

    function renderMarkdownToSafeHtml(rawText) {
        const blocks = [];
        let text = String(rawText || '').replace(/\r\n/g, '\n');

        text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
            const token = `\u0000BLOCK${blocks.length}\u0000`;
            const cls = lang ? ` class="lang-${escapeHtml(lang)}"` : '';
            blocks.push(`<pre class="md-code-block"><code${cls}>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
            return token;
        });

        const lines = text.split('\n');
        const html = [];
        let i = 0;

        while (i < lines.length) {
            const line = lines[i];
            const blockMatch = line.match(/^\u0000BLOCK(\d+)\u0000$/);
            if (blockMatch) {
                html.push(blocks[Number(blockMatch[1])]);
                i++;
                continue;
            }
            if (!line.trim()) {
                i++;
                continue;
            }
            if (/^---+$|^\*\*\*+$|^___+$/.test(line.trim())) {
                html.push('<hr>');
                i++;
                continue;
            }

            const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
            if (headingMatch) {
                const level = headingMatch[1].length;
                html.push(`<h${level}>${formatInlineMarkdown(escapeHtml(headingMatch[2]))}</h${level}>`);
                i++;
                continue;
            }

            if (line.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
                const splitRow = row => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
                const headers = splitRow(line);
                i += 2;
                const rows = [];
                while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
                    rows.push(splitRow(lines[i]));
                    i++;
                }
                const ths = headers.map(h => `<th>${formatInlineMarkdown(escapeHtml(h))}</th>`).join('');
                const trs = rows.map(r => `<tr>${headers.map((_, c) => `<td>${formatInlineMarkdown(escapeHtml(r[c] || ''))}</td>`).join('')}</tr>`).join('');
                html.push(`<div class="md-table-wrap"><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`);
                continue;
            }

            if (/^\s*>\s?/.test(line)) {
                const quoteLines = [];
                while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
                    quoteLines.push(formatInlineMarkdown(escapeHtml(lines[i].replace(/^\s*>\s?/, ''))));
                    i++;
                }
                html.push(`<blockquote>${quoteLines.join('<br>')}</blockquote>`);
                continue;
            }

            if (/^\s*[-*+]\s+/.test(line)) {
                const items = [];
                while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
                    const content = lines[i].replace(/^\s*[-*+]\s+/, '');
                    const taskMatch = content.match(/^\[(x|X| )\]\s+(.*)$/);
                    if (taskMatch) {
                        const checked = taskMatch[1].toLowerCase() === 'x';
                        items.push(`<li class="md-task">${checked ? '☑️' : '⬜'} ${formatInlineMarkdown(escapeHtml(taskMatch[2]))}</li>`);
                    } else {
                        items.push(`<li>${formatInlineMarkdown(escapeHtml(content))}</li>`);
                    }
                    i++;
                }
                html.push(`<ul>${items.join('')}</ul>`);
                continue;
            }

            if (/^\s*\d+\.\s+/.test(line)) {
                const items = [];
                while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
                    items.push(`<li>${formatInlineMarkdown(escapeHtml(lines[i].replace(/^\s*\d+\.\s+/, '')))}</li>`);
                    i++;
                }
                html.push(`<ol>${items.join('')}</ol>`);
                continue;
            }

            const para = [];
            while (
                i < lines.length &&
                lines[i].trim() &&
                !/^#{1,6}\s+/.test(lines[i]) &&
                !/^\s*[-*+]\s+/.test(lines[i]) &&
                !/^\s*\d+\.\s+/.test(lines[i]) &&
                !/^\s*>\s?/.test(lines[i]) &&
                !/^\u0000BLOCK\d+\u0000$/.test(lines[i])
            ) {
                para.push(formatInlineMarkdown(escapeHtml(lines[i])));
                i++;
            }
            html.push(`<p>${para.join('<br>')}</p>`);
        }

        return html.join('\n');
    }

    function renderMarkdownPreview(toolbar, body, text) {
        let mode = 'rendered';
        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'preview-action-btn active';
        viewBtn.textContent = '📖 Podgląd';

        const sourceBtn = document.createElement('button');
        sourceBtn.type = 'button';
        sourceBtn.className = 'preview-action-btn';
        sourceBtn.textContent = '📄 Źródło';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(text, copyBtn));

        toolbar.append(viewBtn, sourceBtn, copyBtn);

        const render = () => {
            body.replaceChildren();
            viewBtn.classList.toggle('active', mode === 'rendered');
            sourceBtn.classList.toggle('active', mode === 'source');
            if (mode === 'rendered') {
                const article = document.createElement('article');
                article.className = 'preview-markdown';
                article.innerHTML = renderMarkdownToSafeHtml(text);
                body.append(article);
            } else {
                renderCodeContainer(body, text, 'md');
            }
        };

        viewBtn.addEventListener('click', () => { mode = 'rendered'; render(); });
        sourceBtn.addEventListener('click', () => { mode = 'source'; render(); });
        render();
    }

    /* ===================== LOG VIEWER ===================== */

    function parseLogLines(text) {
        return String(text || '').replace(/\r\n/g, '\n').split('\n').map((line, idx) => {
            let level = 'other';
            if (/\b(ERROR|FATAL|CRITICAL|EXCEPTION|ERR)\b/i.test(line)) level = 'error';
            else if (/\b(WARN|WARNING)\b/i.test(line)) level = 'warn';
            else if (/\b(INFO)\b/i.test(line)) level = 'info';
            else if (/\b(DEBUG|TRACE)\b/i.test(line)) level = 'debug';
            return { lineNumber: idx + 1, level, text: line };
        });
    }

    function renderLogPreview(toolbar, body, text) {
        const entries = parseLogLines(text);
        const counts = {
            all: entries.length,
            error: entries.filter(e => e.level === 'error').length,
            warn: entries.filter(e => e.level === 'warn').length,
            info: entries.filter(e => e.level === 'info').length
        };

        let activeLevel = 'all';
        let query = '';

        const filters = [
            ['all', `Wszystkie (${counts.all})`],
            ['error', `ERROR (${counts.error})`],
            ['warn', `WARN (${counts.warn})`],
            ['info', `INFO (${counts.info})`]
        ];
        const filterButtons = [];

        filters.forEach(([level, label]) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `preview-action-btn log-filter-${level}${level === 'all' ? ' active' : ''}`;
            btn.textContent = label;
            btn.addEventListener('click', () => {
                activeLevel = level;
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderLines();
            });
            filterButtons.push(btn);
            toolbar.append(btn);
        });

        const searchInput = document.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'preview-search-input';
        searchInput.placeholder = 'Szukaj w logach...';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(text, copyBtn));

        toolbar.append(searchInput, copyBtn);

        const list = document.createElement('div');
        list.className = 'preview-log-list';
        body.append(list);

        const renderLines = () => {
            const filtered = entries.filter(entry => {
                const levelOk = activeLevel === 'all' || entry.level === activeLevel;
                const textOk = !query || entry.text.toLocaleLowerCase('pl').includes(query);
                return levelOk && textOk;
            });

            list.replaceChildren();
            if (filtered.length === 0) {
                list.innerHTML = '<div class="preview-empty">Brak pasujących linii logu.</div>';
                return;
            }

            const frag = document.createDocumentFragment();
            filtered.slice(0, 3000).forEach(entry => {
                const row = document.createElement('div');
                row.className = `log-row log-level-${entry.level}`;
                const num = document.createElement('span');
                num.className = 'log-line-num';
                num.textContent = entry.lineNumber;
                const content = document.createElement('span');
                content.className = 'log-line-text';
                content.textContent = entry.text || ' ';
                row.append(num, content);
                frag.append(row);
            });
            list.append(frag);
        };

        searchInput.addEventListener('input', () => {
            query = searchInput.value.trim().toLocaleLowerCase('pl');
            renderLines();
        });
        renderLines();
    }

    /* ===================== SYNTAX HIGHLIGHT & JSON TREE ===================== */

    const CODE_REGEX_BY_FAMILY = {
        cstyle: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|while|switch|case|break|continue|class|extends|import|export|from|default|async|await|try|catch|finally|throw|new|typeof|instanceof|true|false|null|undefined|public|private|protected|echo|foreach|as|interface|type)\b|\b(\d+(?:\.\d+)?)\b/g,
        python: /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(def|class|return|if|elif|else|for|while|break|continue|import|from|as|with|try|except|finally|raise|async|await|yield|lambda|pass|True|False|None|and|or|not|in|is)\b|\b(\d+(?:\.\d+)?)\b/g,
        sql: /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:''|[^'])*'|"[^"]*")|\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP|BY|ORDER|LIMIT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|ALTER|DROP|INDEX|AS|AND|OR|NOT|NULL|IS|IN|DISTINCT|HAVING|UNION)\b|\b(\d+(?:\.\d+)?)\b/gi,
        markup: /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z0-9:_-]+|\s\/?>)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
        ini: /([;#][^\n]*)|(\[[^\]]+\])|^([A-Za-z0-9_.-]+)(\s*=)/gm,
        yaml: /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|^(\s*[A-Za-z0-9_.-]+)(\s*:)|\b(true|false|null|\d+(?:\.\d+)?)\b/gm,
        json: /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g
    };

    function getSyntaxFamily(ext) {
        if (['js', 'mjs', 'cjs', 'ts', 'jsx', 'tsx', 'php', 'css', 'scss'].includes(ext)) return 'cstyle';
        if (['py', 'sh', 'bash'].includes(ext)) return 'python';
        if (ext === 'sql') return 'sql';
        if (['html', 'htm', 'xml', 'svg'].includes(ext)) return 'markup';
        if (['ini', 'conf', 'env'].includes(ext)) return 'ini';
        if (['yaml', 'yml'].includes(ext)) return 'yaml';
        if (ext === 'json') return 'json';
        return 'plain';
    }

    function highlightCodeLine(line, family) {
        if (family === 'plain') return escapeHtml(line) || ' ';
        const regex = CODE_REGEX_BY_FAMILY[family];
        if (!regex) return escapeHtml(line) || ' ';
        regex.lastIndex = 0;

        let out = '';
        let lastIndex = 0;
        let match;

        while ((match = regex.exec(line)) !== null) {
            if (match.index > lastIndex) {
                out += escapeHtml(line.slice(lastIndex, match.index));
            }
            const full = match[0];
            if (family === 'json') {
                if (match[1] && match[2]) {
                    out += `<span class="tok-key">${escapeHtml(match[1])}</span>${escapeHtml(match[2])}`;
                } else if (match[1]) {
                    out += `<span class="tok-str">${escapeHtml(match[1])}</span>`;
                } else if (match[3]) {
                    out += `<span class="tok-kw">${escapeHtml(match[3])}</span>`;
                } else {
                    out += `<span class="tok-num">${escapeHtml(full)}</span>`;
                }
            } else if (family === 'ini') {
                if (match[1]) out += `<span class="tok-cmt">${escapeHtml(full)}</span>`;
                else if (match[2]) out += `<span class="tok-kw">${escapeHtml(full)}</span>`;
                else if (match[3]) out += `<span class="tok-key">${escapeHtml(match[3])}</span>${escapeHtml(match[4] || '')}`;
                else out += escapeHtml(full);
            } else if (family === 'yaml') {
                if (match[1]) out += `<span class="tok-cmt">${escapeHtml(full)}</span>`;
                else if (match[2]) out += `<span class="tok-str">${escapeHtml(full)}</span>`;
                else if (match[3]) out += `<span class="tok-key">${escapeHtml(match[3])}</span>${escapeHtml(match[4] || '')}`;
                else out += `<span class="tok-num">${escapeHtml(full)}</span>`;
            } else if (family === 'markup') {
                if (match[1]) out += `<span class="tok-cmt">${escapeHtml(full)}</span>`;
                else if (match[2]) out += `<span class="tok-kw">${escapeHtml(full)}</span>`;
                else out += `<span class="tok-str">${escapeHtml(full)}</span>`;
            } else {
                if (match[1]) out += `<span class="tok-cmt">${escapeHtml(full)}</span>`;
                else if (match[2]) out += `<span class="tok-str">${escapeHtml(full)}</span>`;
                else if (match[3]) out += `<span class="tok-kw">${escapeHtml(full)}</span>`;
                else out += `<span class="tok-num">${escapeHtml(full)}</span>`;
            }
            lastIndex = regex.lastIndex;
            if (match[0].length === 0) regex.lastIndex++;
        }

        if (lastIndex < line.length) {
            out += escapeHtml(line.slice(lastIndex));
        }
        return out || ' ';
    }

    function renderCodeContainer(body, text, ext) {
        const family = getSyntaxFamily(ext);
        const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
        const container = document.createElement('div');
        container.className = 'preview-code-view';

        const maxLines = 4000;
        const shown = lines.slice(0, maxLines);
        const html = shown.map((line, idx) =>
            `<div class="code-line"><span class="code-line-num">${idx + 1}</span><span class="code-line-src">${highlightCodeLine(line, family)}</span></div>`
        ).join('');
        container.innerHTML = html;

        if (lines.length > maxLines) {
            const note = document.createElement('div');
            note.className = 'preview-table-truncated';
            note.textContent = `Pokazano pierwsze ${maxLines} z ${lines.length} linii.`;
            container.append(note);
        }
        body.append(container);
    }

    function renderCodePreview(toolbar, body, text, ext) {
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(text, copyBtn));
        toolbar.append(copyBtn);

        if (!text) {
            body.innerHTML = '<div class="preview-empty">(Plik jest pusty)</div>';
            return;
        }
        renderCodeContainer(body, text, ext);
    }

    function buildJsonTreeNode(keyName, value, depth) {
        const isArray = Array.isArray(value);
        const isObject = value !== null && typeof value === 'object';

        if (!isObject) {
            const row = document.createElement('div');
            row.className = 'json-leaf';
            if (keyName !== null) {
                const keySpan = document.createElement('span');
                keySpan.className = 'tok-key';
                keySpan.textContent = `"${keyName}"`;
                row.append(keySpan, ': ');
            }
            const valSpan = document.createElement('span');
            if (typeof value === 'string') {
                valSpan.className = 'tok-str';
                valSpan.textContent = JSON.stringify(value);
            } else if (typeof value === 'number') {
                valSpan.className = 'tok-num';
                valSpan.textContent = String(value);
            } else {
                valSpan.className = 'tok-kw';
                valSpan.textContent = String(value);
            }
            row.append(valSpan);
            return row;
        }

        const keys = Object.keys(value);
        const details = document.createElement('details');
        details.className = 'json-branch';
        if (depth < 2) details.open = true;

        const summary = document.createElement('summary');
        if (keyName !== null) {
            const keySpan = document.createElement('span');
            keySpan.className = 'tok-key';
            keySpan.textContent = `"${keyName}"`;
            summary.append(keySpan, ': ');
        }
        const badge = document.createElement('span');
        badge.className = 'json-count';
        badge.textContent = isArray ? `Array [${keys.length}]` : `Object {${keys.length}}`;
        summary.append(badge);
        details.append(summary);

        const childrenWrap = document.createElement('div');
        childrenWrap.className = 'json-children';
        const limit = 500;
        keys.slice(0, limit).forEach(k => {
            childrenWrap.append(buildJsonTreeNode(isArray ? null : k, value[k], depth + 1));
        });
        if (keys.length > limit) {
            const more = document.createElement('div');
            more.className = 'preview-table-truncated';
            more.textContent = `... i jeszcze ${keys.length - limit} elementów`;
            childrenWrap.append(more);
        }
        details.append(childrenWrap);
        return details;
    }

    function renderJsonPreview(toolbar, body, text) {
        let parsed = null;
        let parseError = '';
        let formatted = text;
        try {
            parsed = JSON.parse(text);
            formatted = JSON.stringify(parsed, null, 2);
        } catch (err) {
            parseError = err.message;
        }

        let mode = parsed !== null ? 'tree' : 'code';

        const treeBtn = document.createElement('button');
        treeBtn.type = 'button';
        treeBtn.className = 'preview-action-btn';
        treeBtn.textContent = '🌳 Drzewo JSON';
        treeBtn.disabled = parsed === null;

        const codeBtn = document.createElement('button');
        codeBtn.type = 'button';
        codeBtn.className = 'preview-action-btn';
        codeBtn.textContent = '💻 Kod';

        const expandBtn = document.createElement('button');
        expandBtn.type = 'button';
        expandBtn.className = 'preview-action-btn';
        expandBtn.textContent = '➕ Rozwiń';

        const collapseBtn = document.createElement('button');
        collapseBtn.type = 'button';
        collapseBtn.className = 'preview-action-btn';
        collapseBtn.textContent = '➖ Zwiń';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(formatted, copyBtn));

        toolbar.append(treeBtn, codeBtn, expandBtn, collapseBtn, copyBtn);

        const render = () => {
            body.replaceChildren();
            treeBtn.classList.toggle('active', mode === 'tree');
            codeBtn.classList.toggle('active', mode === 'code');
            expandBtn.hidden = mode !== 'tree';
            collapseBtn.hidden = mode !== 'tree';

            if (parseError) {
                const warn = document.createElement('div');
                warn.className = 'preview-warning';
                warn.textContent = `Niepoprawny JSON (${parseError}) — pokazano surowy tekst.`;
                body.append(warn);
            }

            if (mode === 'tree' && parsed !== null) {
                const treeWrap = document.createElement('div');
                treeWrap.className = 'preview-json-tree';
                treeWrap.append(buildJsonTreeNode(null, parsed, 0));
                body.append(treeWrap);
            } else {
                renderCodeContainer(body, formatted, 'json');
            }
        };

        treeBtn.addEventListener('click', () => { mode = 'tree'; render(); });
        codeBtn.addEventListener('click', () => { mode = 'code'; render(); });
        expandBtn.addEventListener('click', () => {
            body.querySelectorAll('details.json-branch').forEach(el => { el.open = true; });
        });
        collapseBtn.addEventListener('click', () => {
            body.querySelectorAll('details.json-branch').forEach((el, idx) => { el.open = idx === 0; });
        });
        render();
    }

    /* ===================== SANDBOXED HTML / SVG & ICO ===================== */

    function addBackgroundSwitcher(toolbar, stage, defaultBg = 'checker') {
        const options = [
            ['dark', 'Ciemne'],
            ['light', 'Jasne'],
            ['checker', 'Szachownica']
        ];
        const buttons = [];
        options.forEach(([bgKey, label]) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `preview-action-btn${bgKey === defaultBg ? ' active' : ''}`;
            btn.textContent = label;
            btn.addEventListener('click', () => {
                stage.dataset.bg = bgKey;
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
            buttons.push(btn);
            toolbar.append(btn);
        });
        stage.dataset.bg = defaultBg;
    }

    function renderHtmlPreview(toolbar, body, text) {
        let mode = 'sandbox';

        const frameBtn = document.createElement('button');
        frameBtn.type = 'button';
        frameBtn.className = 'preview-action-btn active';
        frameBtn.textContent = '🛡️ Podgląd (sandbox)';

        const codeBtn = document.createElement('button');
        codeBtn.type = 'button';
        codeBtn.className = 'preview-action-btn';
        codeBtn.textContent = '💻 Źródło HTML';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(text, copyBtn));

        const info = document.createElement('span');
        info.className = 'preview-meta-pill';
        info.textContent = 'Skrypty zablokowane (sandbox)';

        toolbar.append(frameBtn, codeBtn, copyBtn, info);

        const render = () => {
            body.replaceChildren();
            frameBtn.classList.toggle('active', mode === 'sandbox');
            codeBtn.classList.toggle('active', mode === 'code');

            if (mode === 'sandbox') {
                const iframe = document.createElement('iframe');
                iframe.className = 'preview-sandbox-frame preview-sandbox-html';
                iframe.setAttribute('sandbox', '');
                iframe.setAttribute('referrerpolicy', 'no-referrer');
                iframe.srcdoc = text;
                body.append(iframe);
            } else {
                renderCodeContainer(body, text, 'html');
            }
        };

        frameBtn.addEventListener('click', () => { mode = 'sandbox'; render(); });
        codeBtn.addEventListener('click', () => { mode = 'code'; render(); });
        render();
    }

    function renderSvgPreview(toolbar, body, text) {
        let mode = 'visual';

        const visualBtn = document.createElement('button');
        visualBtn.type = 'button';
        visualBtn.className = 'preview-action-btn active';
        visualBtn.textContent = '📐 Podgląd SVG';

        const codeBtn = document.createElement('button');
        codeBtn.type = 'button';
        codeBtn.className = 'preview-action-btn';
        codeBtn.textContent = '💻 Źródło XML';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(text, copyBtn));

        const stage = document.createElement('div');
        stage.className = 'preview-vector-stage';

        toolbar.append(visualBtn, codeBtn);
        addBackgroundSwitcher(toolbar, stage, 'checker');
        toolbar.append(copyBtn);

        const render = () => {
            body.replaceChildren();
            visualBtn.classList.toggle('active', mode === 'visual');
            codeBtn.classList.toggle('active', mode === 'code');

            if (mode === 'visual') {
                stage.replaceChildren();
                const iframe = document.createElement('iframe');
                iframe.className = 'preview-sandbox-frame';
                iframe.setAttribute('sandbox', '');
                iframe.setAttribute('referrerpolicy', 'no-referrer');
                const b64 = utf8ToBase64(text);
                iframe.srcdoc = `<!doctype html><html><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:transparent"><img alt="Podgląd SVG" style="max-width:92vw;max-height:92vh;object-fit:contain" src="data:image/svg+xml;base64,${b64}"></body></html>`;
                stage.append(iframe);
                body.append(stage);
            } else {
                renderCodeContainer(body, text, 'svg');
            }
        };

        visualBtn.addEventListener('click', () => { mode = 'visual'; render(); });
        codeBtn.addEventListener('click', () => { mode = 'code'; render(); });
        render();
    }

    function parseIcoFrames(arrayBuffer) {
        if (arrayBuffer.byteLength < 6) throw new Error('Plik ICO jest uszkodzony lub zbyt krótki.');
        const view = new DataView(arrayBuffer);
        const reserved = view.getUint16(0, true);
        const type = view.getUint16(2, true);
        const count = view.getUint16(4, true);

        if (reserved !== 0 || (type !== 1 && type !== 2) || count === 0) {
            throw new Error('Nieprawidłowy nagłówek pliku ICO.');
        }

        const frames = [];
        for (let i = 0; i < count; i++) {
            const entryOffset = 6 + i * 16;
            if (entryOffset + 16 > arrayBuffer.byteLength) break;

            const width = view.getUint8(entryOffset) || 256;
            const height = view.getUint8(entryOffset + 1) || 256;
            const bitCount = view.getUint16(entryOffset + 6, true);
            const size = view.getUint32(entryOffset + 8, true);
            const dataOffset = view.getUint32(entryOffset + 12, true);

            if (dataOffset + size > arrayBuffer.byteLength) continue;
            const payload = new Uint8Array(arrayBuffer, dataOffset, size);
            const isPng = payload.length >= 8 &&
                payload[0] === 0x89 && payload[1] === 0x50 && payload[2] === 0x4e && payload[3] === 0x47;

            let blob;
            if (isPng) {
                blob = new Blob([payload], { type: 'image/png' });
            } else {
                const singleIco = new Uint8Array(22 + size);
                const outView = new DataView(singleIco.buffer);
                outView.setUint16(0, 0, true);
                outView.setUint16(2, type, true);
                outView.setUint16(4, 1, true);
                singleIco.set(new Uint8Array(arrayBuffer, entryOffset, 12), 6);
                outView.setUint32(18, 22, true);
                singleIco.set(payload, 22);
                blob = new Blob([singleIco], { type: 'image/x-icon' });
            }

            frames.push({
                index: i,
                width,
                height,
                bitCount,
                size,
                format: isPng ? 'PNG' : 'BMP/DIB',
                blob
            });
        }
        return frames;
    }

    function renderIcoPreview(toolbar, body, arrayBuffer) {
        const frames = parseIcoFrames(arrayBuffer);
        const stage = document.createElement('div');
        stage.className = 'preview-ico-grid';
        addBackgroundSwitcher(toolbar, stage, 'checker');

        const countPill = document.createElement('span');
        countPill.className = 'preview-meta-pill';
        countPill.textContent = `Rozmiarów: ${frames.length}`;
        toolbar.append(countPill);

        const urls = [];
        frames.forEach(frame => {
            const url = URL.createObjectURL(frame.blob);
            urls.push(url);
            const card = document.createElement('div');
            card.className = 'preview-ico-card';

            const box = document.createElement('div');
            box.className = 'preview-ico-thumb';
            const img = document.createElement('img');
            img.src = url;
            img.alt = `${frame.width}×${frame.height}`;
            box.append(img);

            const meta = document.createElement('div');
            meta.className = 'preview-ico-meta';
            meta.innerHTML = `<strong>${frame.width}×${frame.height}</strong><span>${frame.format}${frame.bitCount ? ` • ${frame.bitCount} bpp` : ''} • ${formatBytes(frame.size)}</span>`;
            card.append(box, meta);
            stage.append(card);
        });

        body.append(stage);
        return () => urls.forEach(url => URL.revokeObjectURL(url));
    }

    /* ===================== ZIP INSPECTOR ===================== */

    function decodeZipFilename(bytes, isUtf8) {
        if (isUtf8) return new TextDecoder('utf-8').decode(bytes);
        try {
            return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch (_) {
            return new TextDecoder('windows-1250').decode(bytes);
        }
    }

    function formatDosDateTime(dosTime, dosDate) {
        const sec = (dosTime & 0x1f) * 2;
        const min = (dosTime >> 5) & 0x3f;
        const hour = (dosTime >> 11) & 0x1f;
        const day = dosDate & 0x1f;
        const month = (dosDate >> 5) & 0x0f;
        const year = ((dosDate >> 9) & 0x7f) + 1980;
        if (!day || !month) return '—';
        const pad = n => String(n).padStart(2, '0');
        return `${pad(day)}.${pad(month)}.${year} ${pad(hour)}:${pad(min)}:${pad(sec)}`;
    }

    function parseZipDirectory(arrayBuffer) {
        const view = new DataView(arrayBuffer);
        const minOffset = Math.max(0, arrayBuffer.byteLength - 65557);
        let eocdOffset = -1;

        for (let pos = arrayBuffer.byteLength - 22; pos >= minOffset; pos--) {
            if (view.getUint32(pos, true) === 0x06054b50) {
                eocdOffset = pos;
                break;
            }
        }
        if (eocdOffset === -1) {
            throw new Error('Nie znaleziono spisu treści archiwum ZIP.');
        }

        const totalEntries = view.getUint16(eocdOffset + 10, true);
        const cdSize = view.getUint32(eocdOffset + 12, true);
        const cdOffset = view.getUint32(eocdOffset + 16, true);
        if (cdOffset === 0xffffffff || totalEntries === 0xffff) {
            throw new Error('Archiwa ZIP64 nie są jeszcze obsługiwane w podglądzie.');
        }

        const entries = [];
        let cursor = cdOffset;
        const limit = Math.min(arrayBuffer.byteLength, cdOffset + cdSize);

        while (cursor + 46 <= limit && entries.length < totalEntries) {
            if (view.getUint32(cursor, true) !== 0x02014b50) break;

            const flags = view.getUint16(cursor + 8, true);
            const method = view.getUint16(cursor + 10, true);
            const dosTime = view.getUint16(cursor + 12, true);
            const dosDate = view.getUint16(cursor + 14, true);
            const compressedSize = view.getUint32(cursor + 20, true);
            const uncompressedSize = view.getUint32(cursor + 24, true);
            const nameLen = view.getUint16(cursor + 28, true);
            const extraLen = view.getUint16(cursor + 30, true);
            const commentLen = view.getUint16(cursor + 32, true);
            const localHeaderOffset = view.getUint32(cursor + 42, true);

            const nameBytes = new Uint8Array(arrayBuffer, cursor + 46, nameLen);
            const name = decodeZipFilename(nameBytes, (flags & 0x0800) !== 0);
            const isDir = name.endsWith('/');

            entries.push({
                name,
                isDir,
                isEncrypted: (flags & 0x0001) !== 0,
                method,
                compressedSize,
                uncompressedSize,
                localHeaderOffset,
                modified: formatDosDateTime(dosTime, dosDate)
            });

            cursor += 46 + nameLen + extraLen + commentLen;
        }
        return entries;
    }

    async function extractZipEntry(arrayBuffer, entry) {
        if (entry.isEncrypted) {
            throw new Error('Ten plik w archiwum jest zaszyfrowany hasłem.');
        }
        const view = new DataView(arrayBuffer);
        const offset = entry.localHeaderOffset;
        if (offset + 30 > arrayBuffer.byteLength || view.getUint32(offset, true) !== 0x04034b50) {
            throw new Error('Uszkodzony lokalny nagłówek pliku w archiwum.');
        }

        const nameLen = view.getUint16(offset + 26, true);
        const extraLen = view.getUint16(offset + 28, true);
        const dataStart = offset + 30 + nameLen + extraLen;
        const dataEnd = dataStart + entry.compressedSize;
        if (dataEnd > arrayBuffer.byteLength) {
            throw new Error('Dane pliku wykraczają poza rozmiar archiwum.');
        }

        const compressed = new Uint8Array(arrayBuffer, dataStart, entry.compressedSize);
        if (entry.method === 0) {
            return new Blob([compressed]);
        }
        if (entry.method === 8) {
            if (typeof DecompressionStream === 'undefined') {
                throw new Error('Twoja przeglądarka nie obsługuje DecompressionStream (DEFLATE).');
            }
            const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
            return await new Response(stream).blob();
        }
        throw new Error(`Nieobsługiwana metoda kompresji ZIP (${entry.method}).`);
    }

    function renderZipPreview(toolbar, body, arrayBuffer) {
        const entries = parseZipDirectory(arrayBuffer);
        const filesOnly = entries.filter(e => !e.isDir);
        const totalUnpacked = filesOnly.reduce((sum, e) => sum + e.uncompressedSize, 0);

        const searchInput = document.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'preview-search-input';
        searchInput.placeholder = 'Szukaj pliku w archiwum...';

        const statsPill = document.createElement('span');
        statsPill.className = 'preview-meta-pill';
        statsPill.textContent = `Plików: ${filesOnly.length} • Po rozpakowaniu: ${formatBytes(totalUnpacked)}`;

        toolbar.append(searchInput, statsPill);

        const wrap = document.createElement('div');
        wrap.className = 'preview-table-wrap';
        const table = document.createElement('table');
        table.className = 'preview-data-table';
        table.innerHTML = '<thead><tr><th>Ścieżka</th><th>Rozmiar</th><th>Po kompresji</th><th>Data</th><th>Akcja</th></tr></thead>';
        const tbody = document.createElement('tbody');
        table.append(tbody);
        wrap.append(table);
        body.append(wrap);

        const renderRows = () => {
            const q = searchInput.value.trim().toLocaleLowerCase('pl');
            const filtered = q ? entries.filter(e => e.name.toLocaleLowerCase('pl').includes(q)) : entries;
            tbody.replaceChildren();

            if (filtered.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="preview-table-truncated">Brak pasujących plików w archiwum.</td></tr>';
                return;
            }

            const frag = document.createDocumentFragment();
            filtered.slice(0, 1000).forEach(entry => {
                const tr = document.createElement('tr');
                const nameTd = document.createElement('td');
                nameTd.textContent = `${entry.isDir ? '📁 ' : ''}${entry.name}`;
                const sizeTd = document.createElement('td');
                sizeTd.textContent = entry.isDir ? '—' : formatBytes(entry.uncompressedSize);
                const compTd = document.createElement('td');
                compTd.textContent = entry.isDir ? '—' : formatBytes(entry.compressedSize);
                const dateTd = document.createElement('td');
                dateTd.textContent = entry.modified;
                const actionTd = document.createElement('td');

                if (!entry.isDir) {
                    const extractBtn = document.createElement('button');
                    extractBtn.type = 'button';
                    extractBtn.className = 'preview-action-btn preview-extract-btn';
                    extractBtn.textContent = entry.isEncrypted ? '🔒 Szyfrowany' : '⬇️ Wypakuj';
                    extractBtn.disabled = entry.isEncrypted || (entry.method !== 0 && entry.method !== 8);
                    extractBtn.addEventListener('click', async () => {
                        extractBtn.disabled = true;
                        extractBtn.textContent = 'Wypakowuję...';
                        try {
                            const blob = await extractZipEntry(arrayBuffer, entry);
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = entry.name.split('/').pop() || 'plik';
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            setTimeout(() => URL.revokeObjectURL(url), 10000);
                            extractBtn.textContent = '✅ Pobrano';
                        } catch (err) {
                            extractBtn.textContent = `⚠️ ${err.message}`;
                        } finally {
                            setTimeout(() => {
                                extractBtn.disabled = false;
                                extractBtn.textContent = '⬇️ Wypakuj';
                            }, 2000);
                        }
                    });
                    actionTd.append(extractBtn);
                }

                tr.append(nameTd, sizeTd, compTd, dateTd, actionTd);
                frag.append(tr);
            });
            tbody.append(frag);
        };

        searchInput.addEventListener('input', renderRows);
        renderRows();
    }

    /* ===================== BINARY METADATA & SHA-256 ===================== */

    function readAscii(bytes, start, length) {
        let str = '';
        const end = Math.min(bytes.length, start + length);
        for (let i = start; i < end; i++) {
            const c = bytes[i];
            if (c >= 32 && c <= 126) str += String.fromCharCode(c);
        }
        return str.trim();
    }

    function detectBinaryMetadata(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        const view = new DataView(arrayBuffer);
        const details = [];

        if (bytes.length >= 64 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
            details.push(['Format', 'Windows PE / DOS (MZ)']);
            const peOffset = view.getUint32(0x3c, true);
            if (peOffset + 24 <= bytes.length &&
                bytes[peOffset] === 0x50 && bytes[peOffset + 1] === 0x45 &&
                bytes[peOffset + 2] === 0x00 && bytes[peOffset + 3] === 0x00) {
                const machine = view.getUint16(peOffset + 4, true);
                const sections = view.getUint16(peOffset + 6, true);
                const timestamp = view.getUint32(peOffset + 8, true);
                const characteristics = view.getUint16(peOffset + 22, true);
                const machines = {
                    0x014c: 'x86 (32-bit)',
                    0x8664: 'x86_64 (64-bit)',
                    0xaa64: 'ARM64',
                    0x01c4: 'ARMv7'
                };
                details.push(['Architektura', machines[machine] || `0x${machine.toString(16)}`]);
                details.push(['Typ obrazu', (characteristics & 0x2000) ? 'Biblioteka DLL' : 'Plik wykonywalny EXE']);
                details.push(['Liczba sekcji', String(sections)]);
                if (timestamp > 0) {
                    details.push(['Znacznik kompilacji', new Date(timestamp * 1000).toLocaleString('pl-PL')]);
                }
                if (peOffset + 24 + 70 <= bytes.length) {
                    const optMagic = view.getUint16(peOffset + 24, true);
                    details.push(['Nagłówek opcjonalny', optMagic === 0x20b ? 'PE32+ (64-bit)' : optMagic === 0x10b ? 'PE32 (32-bit)' : `0x${optMagic.toString(16)}`]);
                    const subsys = view.getUint16(peOffset + 24 + 68, true);
                    const subsystems = { 1: 'Native', 2: 'Windows GUI', 3: 'Windows Console' };
                    if (subsystems[subsys]) details.push(['Podsystem', subsystems[subsys]]);
                }
            }
        } else if (bytes.length >= 32 &&
            bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0 &&
            bytes[4] === 0xa1 && bytes[5] === 0xb1 && bytes[6] === 0x1a && bytes[7] === 0xe1) {
            details.push(['Format', 'Microsoft Compound File / MSI (OLE2)']);
            details.push(['Wersja CFB', `${view.getUint16(26, true)}.${view.getUint16(24, true)}`]);
            details.push(['Rozmiar sektora', `${1 << view.getUint16(30, true)} B`]);
        } else if (bytes.length >= 0x8800 && readAscii(bytes, 0x8001, 5) === 'CD001') {
            details.push(['Format', 'Obraz płyty ISO-9660']);
            const volumeId = readAscii(bytes, 0x8028, 32);
            const systemId = readAscii(bytes, 0x8008, 32);
            const appId = readAscii(bytes, 0x823e, 128);
            const spaceBlocks = view.getUint32(0x8050, true);
            const blockSize = view.getUint16(0x8080, true) || 2048;
            if (volumeId) details.push(['Etykieta woluminu', volumeId]);
            if (systemId) details.push(['System', systemId]);
            if (appId) details.push(['Aplikacja tworząca', appId]);
            details.push(['Rozmiar logiczny', `${spaceBlocks} bloków × ${blockSize} B`]);
        } else if (bytes.length >= 4 && bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
            details.push(['Format', bytes[4] === 2 ? 'Linux ELF 64-bit' : 'Linux ELF 32-bit']);
        } else if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
            details.push(['Format', 'Kontener ZIP / APK / JAR']);
        } else {
            const magicHex = Array.from(bytes.slice(0, 8), b => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
            details.push(['Format', 'Surowe dane binarne']);
            details.push(['Sygnatura (pierwsze 8 B)', magicHex || '—']);
        }

        details.push(['Rozmiar w pamięci', formatBytes(arrayBuffer.byteLength)]);
        return details;
    }

    function buildHexDump(arrayBuffer, maxBytes = 512) {
        const bytes = new Uint8Array(arrayBuffer, 0, Math.min(arrayBuffer.byteLength, maxBytes));
        const lines = [];
        for (let offset = 0; offset < bytes.length; offset += 16) {
            const slice = bytes.slice(offset, offset + 16);
            const hex = Array.from(slice, b => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
            const ascii = Array.from(slice, b => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
            lines.push(`${offset.toString(16).padStart(4, '0')}:  ${hex}  |${ascii}|`);
        }
        return lines.join('\n');
    }

    async function computeSha256Hex(arrayBuffer) {
        const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
        return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    }

    async function renderBinaryPreview(toolbar, body, arrayBuffer) {
        const details = detectBinaryMetadata(arrayBuffer);
        const sha256 = await computeSha256Hex(arrayBuffer);

        const copyHashBtn = document.createElement('button');
        copyHashBtn.type = 'button';
        copyHashBtn.className = 'preview-action-btn';
        copyHashBtn.textContent = '📋 Kopiuj SHA-256';
        copyHashBtn.addEventListener('click', () => copyTextToClipboard(sha256, copyHashBtn));

        const verifyInput = document.createElement('input');
        verifyInput.type = 'text';
        verifyInput.className = 'preview-search-input';
        verifyInput.placeholder = 'Wklej oczekiwaną sumę SHA-256 do porównania...';

        const verifyStatus = document.createElement('span');
        verifyStatus.className = 'preview-meta-pill';
        verifyStatus.textContent = 'Weryfikacja sumy';

        verifyInput.addEventListener('input', () => {
            const expected = verifyInput.value.trim().toLowerCase();
            if (!expected) {
                verifyStatus.textContent = 'Weryfikacja sumy';
                verifyStatus.dataset.match = '';
                return;
            }
            const ok = expected === sha256;
            verifyStatus.textContent = ok ? '✅ Suma zgodna' : '❌ Suma niezgodna';
            verifyStatus.dataset.match = ok ? 'ok' : 'fail';
        });

        toolbar.append(copyHashBtn, verifyInput, verifyStatus);

        const panel = document.createElement('div');
        panel.className = 'preview-binary-panel';
        const rowsHtml = details.map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join('');
        panel.innerHTML = `
            <div class="preview-hash-box">
                <strong>SHA-256:</strong>
                <code>${sha256}</code>
            </div>
            <table class="preview-meta-table"><tbody>${rowsHtml}</tbody></table>
            <h3>Podgląd nagłówka (pierwsze ${Math.min(512, arrayBuffer.byteLength)} B)</h3>
            <pre class="preview-hex-dump">${escapeHtml(buildHexDump(arrayBuffer))}</pre>
        `;
        body.append(panel);
    }

    /* ===================== FONT PREVIEW ===================== */

    async function renderFontPreview(toolbar, body, arrayBuffer, filename) {
        const fontFamily = `MagazynPreviewFont_${Date.now()}`;
        const face = new FontFace(fontFamily, arrayBuffer);
        await face.load();
        document.fonts.add(face);

        const sampleInput = document.createElement('input');
        sampleInput.type = 'text';
        sampleInput.className = 'preview-search-input';
        sampleInput.value = 'Zażółć gęślą jaźń — ZAŻÓŁĆ GĘŚLĄ JAŹŃ 0123456789';

        const infoPill = document.createElement('span');
        infoPill.className = 'preview-meta-pill';
        infoPill.textContent = `Załadowano font: ${filename}`;

        toolbar.append(sampleInput, infoPill);

        const wrap = document.createElement('div');
        wrap.className = 'preview-font-specimen';
        const sizes = [14, 20, 28, 40, 56];

        const renderSamples = () => {
            wrap.replaceChildren();
            const text = sampleInput.value || 'Zażółć gęślą jaźń';
            sizes.forEach(px => {
                const row = document.createElement('div');
                row.className = 'preview-font-row';
                const label = document.createElement('span');
                label.className = 'preview-font-size-label';
                label.textContent = `${px}px`;
                const sample = document.createElement('div');
                sample.className = 'preview-font-sample';
                sample.style.fontFamily = `"${fontFamily}", sans-serif`;
                sample.style.fontSize = `${px}px`;
                sample.textContent = text;
                row.append(label, sample);
                wrap.append(row);
            });
        };

        sampleInput.addEventListener('input', renderSamples);
        renderSamples();
        body.append(wrap);

        return () => {
            document.fonts.delete(face);
        };
    }

    /* ===================== SUBTITLES (SRT / VTT) ===================== */

    function parseSubtitles(rawText) {
        const normalized = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
        const blocks = normalized.split(/\n{2,}/);
        const cues = [];

        blocks.forEach(block => {
            const lines = block.split('\n').map(l => l.trimEnd());
            if (!lines.length || /^WEBVTT/i.test(lines[0]) || /^NOTE\b/i.test(lines[0])) return;

            const timeLineIndex = lines.findIndex(l => l.includes('-->'));
            if (timeLineIndex === -1) return;

            const timeParts = lines[timeLineIndex].split('-->');
            const start = timeParts[0].trim();
            const end = (timeParts[1] || '').trim().split(/\s+/)[0];
            const text = lines.slice(timeLineIndex + 1).join('\n').trim();
            if (!text) return;

            cues.push({ index: cues.length + 1, start, end, text });
        });
        return cues;
    }

    function srtToVtt(rawText) {
        const cleaned = String(rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
        const converted = cleaned.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
        return /^WEBVTT/i.test(converted.trimStart()) ? converted : `WEBVTT\n\n${converted}`;
    }

    function renderSubtitlesPreview(toolbar, body, text) {
        const cues = parseSubtitles(text);
        let mode = 'cues';

        const cuesBtn = document.createElement('button');
        cuesBtn.type = 'button';
        cuesBtn.className = 'preview-action-btn active';
        cuesBtn.textContent = `💬 Kwestie (${cues.length})`;

        const sourceBtn = document.createElement('button');
        sourceBtn.type = 'button';
        sourceBtn.className = 'preview-action-btn';
        sourceBtn.textContent = '📄 Źródło';

        const searchInput = document.createElement('input');
        searchInput.type = 'search';
        searchInput.className = 'preview-search-input';
        searchInput.placeholder = 'Szukaj w napisach...';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'preview-action-btn';
        copyBtn.textContent = '📋 Kopiuj całość';
        copyBtn.addEventListener('click', () => copyTextToClipboard(text, copyBtn));

        toolbar.append(cuesBtn, sourceBtn, searchInput, copyBtn);

        const render = () => {
            body.replaceChildren();
            cuesBtn.classList.toggle('active', mode === 'cues');
            sourceBtn.classList.toggle('active', mode === 'source');
            searchInput.hidden = mode !== 'cues';

            if (mode === 'source') {
                renderCodeContainer(body, text, 'txt');
                return;
            }

            const q = searchInput.value.trim().toLocaleLowerCase('pl');
            const filtered = q ? cues.filter(c => c.text.toLocaleLowerCase('pl').includes(q)) : cues;

            if (filtered.length === 0) {
                body.innerHTML = '<div class="preview-empty">Brak pasujących napisów.</div>';
                return;
            }

            const list = document.createElement('div');
            list.className = 'preview-subtitles-list';
            const frag = document.createDocumentFragment();
            filtered.forEach(cue => {
                const item = document.createElement('div');
                item.className = 'preview-subtitle-cue';
                const time = document.createElement('div');
                time.className = 'preview-subtitle-time';
                time.textContent = `#${cue.index}  ${cue.start} → ${cue.end}`;
                const cueText = document.createElement('div');
                cueText.className = 'preview-subtitle-text';
                cueText.textContent = cue.text;
                item.append(time, cueText);
                frag.append(item);
            });
            list.append(frag);
            body.append(list);
        };

        cuesBtn.addEventListener('click', () => { mode = 'cues'; render(); });
        sourceBtn.addEventListener('click', () => { mode = 'source'; render(); });
        searchInput.addEventListener('input', render);
        render();
    }

    /* ===================== PDF NATIVE FRAME ===================== */

    function renderPdfPreview(toolbar, body, arrayBuffer) {
        const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);

        const infoPill = document.createElement('span');
        infoPill.className = 'preview-meta-pill';
        infoPill.textContent = `Wbudowany czytnik PDF przeglądarki (${formatBytes(arrayBuffer.byteLength)})`;
        toolbar.append(infoPill);

        const frame = document.createElement('iframe');
        frame.className = 'preview-pdf-frame';
        frame.src = url;
        body.append(frame);

        return () => URL.revokeObjectURL(url);
    }

    /* ===================== MAIN DISPATCHER ===================== */

    async function renderFilePreview({ toolbar, body, file, arrayBuffer }) {
        toolbar.replaceChildren();
        body.replaceChildren();

        const info = getPreviewInfo(file.name);
        if (!info) {
            body.innerHTML = '<div class="preview-empty">Ten typ pliku nie ma jeszcze podglądu.</div>';
            return null;
        }

        const decodeText = () => new TextDecoder('utf-8').decode(arrayBuffer);

        switch (info.kind) {
            case 'csv':
                renderCsvPreview(toolbar, body, decodeText(), info.ext);
                return null;
            case 'markdown':
                renderMarkdownPreview(toolbar, body, decodeText());
                return null;
            case 'log':
                renderLogPreview(toolbar, body, decodeText());
                return null;
            case 'json':
                renderJsonPreview(toolbar, body, decodeText());
                return null;
            case 'html':
                renderHtmlPreview(toolbar, body, decodeText());
                return null;
            case 'svg':
                renderSvgPreview(toolbar, body, decodeText());
                return null;
            case 'ico':
                return renderIcoPreview(toolbar, body, arrayBuffer);
            case 'zip':
                renderZipPreview(toolbar, body, arrayBuffer);
                return null;
            case 'binary':
                await renderBinaryPreview(toolbar, body, arrayBuffer);
                return null;
            case 'font':
                return await renderFontPreview(toolbar, body, arrayBuffer, file.name);
            case 'subtitles':
                renderSubtitlesPreview(toolbar, body, decodeText());
                return null;
            case 'pdf':
                return renderPdfPreview(toolbar, body, arrayBuffer);
            case 'code':
            default:
                renderCodePreview(toolbar, body, decodeText(), info.ext);
                return null;
        }
    }

    const api = {
        escapeHtml,
        getPreviewInfo,
        formatBytes,
        detectCsvDelimiter,
        parseDelimitedText,
        renderMarkdownToSafeHtml,
        parseLogLines,
        highlightCodeLine,
        parseIcoFrames,
        parseZipDirectory,
        extractZipEntry,
        detectBinaryMetadata,
        parseSubtitles,
        srtToVtt,
        renderFilePreview
    };

    global.MagazynPreviewers = api;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
