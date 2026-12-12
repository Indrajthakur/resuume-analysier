import { analyze, revisedText, validateUpload, MAX_TEXT } from './engine.js';
import { samples } from './samples.js';
const esc = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name) => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${({ upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>', arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>', check: '<path d="m5 12 4 4L19 6"/>', lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8m-8 4h6"/>', spark: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>', download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>', reset: '<path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>' }[name] || '')}</svg>`;
function finding(f) { return `<article class="finding"><h4>${esc(f.title)}</h4>${f.excerpt ? `<blockquote>${esc(f.excerpt)}</blockquote>` : ''}<p>${esc(f.why)}</p><div class="example"><b>Try this:</b> ${esc(f.example)}</div></article>`; }
export function mount(root) {
    root.innerHTML = `<header class="top"><div class="top-inner"><a class="brand" href="#top" aria-label="ResumeLens home"><span class="mark">${icon('spark')}</span>Resume<span>Lens</span><small>V1</small></a><div class="top-actions"><span class="privacy">${icon('lock')} Private by default</span><button id="reset" class="ghost">${icon('reset')} Reset</button></div></div></header><main id="top"><section class="hero"><div class="eyebrow"><span class="dot"></span> YOUR APPLICATION, IN FOCUS</div><h1>A clearer résumé.<br><em>A stronger next step.</em></h1><p>Know what to cut, add and keep. Get practical feedback grounded in your own experience, not a prediction of whether you'll get hired.</p><div class="hero-tags"><span>${icon('check')} Evidence-first</span><span>${icon('check')} No account needed</span><span>${icon('check')} Free rule-based review</span></div></section><nav class="steps" aria-label="Review progress"><span class="step active" id="step1"><i>1</i> Add résumé</span><span class="step-line"></span><span class="step" id="step2"><i>2</i> Review evidence</span><span class="step-line"></span><span class="step" id="step3"><i>3</i> Edit & export</span></nav><section class="workspace"><div class="section-head"><div><div class="eyebrow">01 / INPUT</div><h2>Your review workspace</h2></div><span class="muted">PDF · DOCX · Plain text</span></div><div class="input-grid"><article class="panel"><div class="panel-heading"><span class="panel-icon">${icon('file')}</span><div><h3>Your résumé</h3><p>Upload a document or paste your text.</p></div></div><label class="drop" id="drop" for="file" tabindex="0"><span class="upload-icon">${icon('upload')}</span><strong>Choose a résumé or drop it here</strong><span>PDF or DOCX · up to 5 MB</span><input id="file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label><p class="small muted">Uploads are sent to this app's server for text extraction only; not to an AI provider. Nothing is saved by the app.</p><div class="field-label"><label for="resume">Editable text preview</label><span id="count">0 characters</span></div><textarea id="resume" maxlength="60000" rows="11" placeholder="Paste your résumé here, or review the extracted text…"></textarea><div id="upload-status" role="status" aria-live="polite" class="status"></div></article><article class="panel"><div class="panel-heading"><span class="panel-icon alt">${icon('spark')}</span><div><h3>Job description <small>Optional</small></h3><p>Tailor the review to an actual opportunity.</p></div></div><div class="field-label"><label for="jd">Target job description</label><span id="jd-count">0 characters</span></div><textarea id="jd" maxlength="60000" rows="15" placeholder="Paste the role, required qualifications and preferred qualifications…"></textarea><p class="small muted">Leave this blank for a general review. Missing words are not proof of missing skills.</p><div class="sample-box"><b>Just exploring?</b><p>Try a fictional sample résumé + job description.</p><button class="sample" data-sample="student">Student · no formal experience ${icon('arrow')}</button><button class="sample" data-sample="switcher">Career switcher · retail to data ${icon('arrow')}</button></div></article></div><div class="action-bar"><div><b>Ready to review?</b><p>Transparent rules, not an official ATS score.</p></div><button class="primary" id="analyze">Analyze résumé ${icon('arrow')}</button></div><div id="input-error" role="alert" class="status error"></div></section><section id="results" hidden aria-labelledby="review-title"><div class="section-head"><div><div class="eyebrow">02 / EVIDENCE REVIEW</div><h2 id="review-title" tabindex="-1">Your résumé review</h2></div><span id="mode" class="mode"></span></div><p class="muted">This is a rules-based text review, not an official ATS score, verification of credentials, or hiring prediction. Review uncertain matches manually.</p><div class="review-grid"><div><div class="panel first"><div class="section-head compact"><h3>Fix these first</h3><span class="mini">PRIORITY ORDER</span></div><div id="first"></div></div><div class="panel review-block"><h3>Too much / Missing / Keep</h3><div id="categories"></div></div></div><aside><div class="panel review-block"><h3>Job qualification evidence</h3><div id="matches"></div></div><div class="panel review-block"><h3>Parsing & structure</h3><p class="muted small">Separate from job fit. Text checks cannot assess visual layout or guarantee ATS parsing.</p><div id="structure"></div></div></aside></div><section class="edit-area"><div class="section-head"><div><div class="eyebrow">03 / EDIT & EXPORT</div><h2>Make it yours</h2></div></div><p class="muted">Accept a conservative suggestion or write your own. Only include facts you can confirm. A blank accepted suggestion removes that line.</p><div class="panel" id="edits"></div><div class="panel export"><div class="section-head compact"><h3>Revised résumé</h3><div class="export-buttons"><button class="ghost" id="copy">${icon('copy')} Copy</button><button class="primary" id="download">${icon('download')} Download .txt</button></div></div><p class="small muted">This is plain text, not the original document formatting. You can edit it directly; changing or undoing a bullet rebuilds this preview from your accepted edits.</p><textarea id="revised" rows="13" aria-label="Revised résumé text"></textarea><div id="export-status" class="status" role="status"></div></div></section></section></main><footer><span>ResumeLens <b>·</b> Evidence over assumptions.</span><span>No accounts. No billing. No auto-applying.</span></footer>`;
    const q = (id) => root.querySelector('#' + id);
    const resume = q('resume'), jd = q('jd'), file = q('file'), revised = q('revised');
    let snapshot = '', review = null, edits = {}, generation = 0, busy = false, controller = null;
    function counts() { q('count').textContent = `${resume.value.length.toLocaleString()} characters`; q('jd-count').textContent = `${jd.value.length.toLocaleString()} characters`; }
    function step(n) { for (let i = 1; i <= 3; i++) {
        const el = q('step' + i);
        el.classList.toggle('active', i === n);
        el.classList.toggle('complete', i < n);
        if (i === n)
            el.setAttribute('aria-current', 'step');
        else
            el.removeAttribute('aria-current');
    } }
    function invalidate() { review = null; edits = {}; snapshot = ''; revised.value = ''; q('results').hidden = true; step(1); q('input-error').textContent = ''; counts(); }
    function setBusy(value) { busy = value; q('analyze').disabled = value; file.disabled = value; }
    resume.addEventListener('input', () => { generation++; controller?.abort(); setBusy(false); invalidate(); });
    jd.addEventListener('input', invalidate);
    async function upload(f) { controller?.abort(); const token = ++generation; const status = q('upload-status'); const err = validateUpload(f.name, f.type, f.size); if (err) {
        setBusy(false);
        file.value = '';
        status.textContent = err;
        status.className = 'status error';
        return;
    } controller = new AbortController(); setBusy(true); status.textContent = 'Extracting text…'; status.className = 'status'; try {
        const res = await fetch('/api/extract', { method: 'POST', headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-File-Extension': f.name.split('.').pop().toLowerCase() }, body: f, signal: controller.signal });
        const data = await res.json();
        if (token !== generation)
            return;
        if (!res.ok)
            throw new Error(data.error || 'Extraction failed.');
        if (!data.text?.trim()) {
            resume.value = '';
            invalidate();
            status.className = 'status error';
            status.textContent = 'No readable text was found. This may be a scanned or image-only document; OCR is not included. Copy or transcribe your résumé and paste it above.';
        }
        else {
            resume.value = String(data.text).slice(0, MAX_TEXT);
            invalidate();
            status.textContent = `Extracted ${f.name}. Compare with the original and correct missing or scrambled text before analysis.${data.truncated ? ' Text was truncated at 60,000 characters.' : ''}`;
        }
    }
    catch (e) {
        if (token === generation) {
            status.className = 'status error';
            status.textContent = e instanceof Error ? e.message : 'Could not extract text. Please paste it instead.';
        }
    }
    finally {
        if (token === generation) {
            setBusy(false);
            file.value = '';
        }
    } }
    file.addEventListener('change', () => { if (file.files?.[0])
        void upload(file.files[0]); });
    const drop = q('drop');
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!busy)
            file.click();
    } });
    for (const event of ['dragover', 'dragenter'])
        drop.addEventListener(event, e => { e.preventDefault(); drop.classList.add('drag'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('drag'); const f = e.dataTransfer?.files[0]; if (f)
        void upload(f); });
    root.querySelectorAll('[data-sample]').forEach(btn => btn.onclick = () => { generation++; controller?.abort(); setBusy(false); const sample = samples[btn.dataset.sample]; resume.value = sample.resume; jd.value = sample.jd; invalidate(); q('upload-status').className = 'status'; q('upload-status').textContent = 'Fictional sample loaded. No real applicant information.'; });
    function reset() { generation++; controller?.abort(); setBusy(false); resume.value = ''; jd.value = ''; file.value = ''; q('upload-status').textContent = ''; q('export-status').textContent = ''; for (const id of ['first', 'categories', 'matches', 'structure', 'edits'])
        q(id).replaceChildren(); invalidate(); resume.focus(); }
    q('reset').addEventListener('click', reset);
    const empty = (msg) => `<p class="empty">${esc(msg)}</p>`;
    function renderReview(r) { q('first').innerHTML = r.first.map((f, i) => `<div class="priority-row"><span class="number">0${i + 1}</span>${finding(f)}</div>`).join(''); q('categories').innerHTML = [['Too much', 'cut', r.tooMuch, 'No obvious repetition or broad wording flagged.'], ['Missing · useful details to consider', 'add', r.missing.filter(f => f.title !== 'Review required qualification'), 'No obvious context gaps flagged.'], ['Missing · job requirements not fully evidenced', 'add', r.missing.filter(f => f.title === 'Review required qualification'), 'No required qualification gaps flagged by these rules.'], ['Keep', 'keep', r.keep, 'No action-based excerpts surfaced; review your text manually.']].map(([title, cl, items, msg]) => `<details class="category" open><summary><span class="category-label ${cl}">${esc(title)}</span><span>${items.length}</span></summary>${items.map(finding).join('') || empty(msg)}</details>`).join(''); q('matches').innerHTML = !jd.value.trim() ? empty('General review selected. Add a job description to compare qualifications.') : !r.matches.length ? empty('No clear requirement lines were detected. Try placing each qualification on a separate line.') : ['Required', 'Preferred', 'Unspecified'].map(g => { const m = r.matches.filter(x => x.group === g); return `<div class="match-group"><h4>${g === 'Unspecified' ? 'Unspecified · review classification' : g}</h4>${m.map(x => `<article class="match"><div class="match-top"><b>${esc(x.requirement)}</b><span class="pill ${x.status === 'Supported' ? 'good' : x.status === 'Partial' ? 'partial' : 'none'}">${x.status}</span></div>${x.excerpt ? `<blockquote>${esc(x.excerpt)}</blockquote><button class="evidence-link" data-evidence="${esc(x.excerpt)}">Locate in résumé ↗</button>` : ''}<p>${esc(x.reason)}</p></article>`).join('') || empty('No lines classified in this group.')}</div>`; }).join('') + '<p class="small muted">Classification follows headings and cue words. Matching is lexical and conservative; complex, duration and credential requirements need manual review.</p>'; q('structure').innerHTML = r.structure.map(finding).join('') || empty('No obvious text-structure issues detected. Compare the preview with your source file.'); }
    q('matches').addEventListener('click', e => { const b = e.target.closest('[data-evidence]'); if (!b)
        return; const excerpt = b.dataset.evidence || ''; const at = resume.value.indexOf(excerpt); if (at >= 0) {
        resume.focus();
        resume.setSelectionRange(at, at + excerpt.length);
        resume.scrollIntoView({ block: 'center' });
    } });
    function renderEdits() { const list = review?.suggestions || []; const rows = snapshot.split(/\r?\n/); const custom = rows.map((line, id) => ({ id, original: line, suggested: line, reason: 'Manual edit — preserve actual facts.' })).filter(x => x.original.trim() && !list.some(s => s.id === x.id)); q('edits').innerHTML = `<div class="section-head compact"><h3>Bullet editor</h3><span class="mini">${list.length} SAFE SUGGESTIONS</span></div>${list.map(editCard).join('') || empty('No automatic wording changes are safe enough to propose. Use the manual editor below.')}<details class="manual"><summary>Edit any original line</summary><label for="manual-select">Select a line</label><select id="manual-select"><option value="">Choose a line…</option>${custom.map(s => `<option value="${s.id}">${esc(s.original.slice(0, 150))}</option>`).join('')}</select><div id="manual-card"></div></details>`; q('manual-select').onchange = e => { const id = e.currentTarget.value; const s = custom.find(x => String(x.id) === id); q('manual-card').innerHTML = s ? editCard(s) : ''; }; }
    function editCard(s) { const accepted = Object.prototype.hasOwnProperty.call(edits, s.id); return `<article class="edit-card" data-id="${s.id}"><p class="small muted">${esc(s.reason)}</p><div class="compare"><div><label>Original</label><pre>${esc(s.original)}</pre></div><div><label for="edit-${s.id}">Suggested / edited</label><textarea id="edit-${s.id}" rows="3">${esc(accepted ? edits[s.id] : s.suggested)}</textarea></div></div><div class="edit-controls"><button class="secondary" data-action="accept">${icon('check')} Accept</button><button class="ghost" data-action="edit">Edit</button><button class="ghost" data-action="undo" ${accepted ? '' : 'disabled'}>Undo</button><span class="small accepted" role="status">${accepted ? 'Accepted' : ''}</span></div></article>`; }
    q('edits').addEventListener('click', e => { const btn = e.target.closest('button[data-action]'); if (!btn)
        return; const card = btn.closest('.edit-card'), id = Number(card.dataset.id), field = card.querySelector('textarea'), status = card.querySelector('.accepted'), undo = card.querySelector('[data-action="undo"]'); if (btn.dataset.action === 'edit') {
        field.focus();
        return;
    } if (btn.dataset.action === 'accept') {
        edits[id] = field.value;
        status.textContent = 'Accepted';
        undo.disabled = false;
    }
    else {
        delete edits[id];
        field.value = review?.suggestions.find(s => s.id === id)?.suggested ?? snapshot.split(/\r?\n/)[id];
        status.textContent = 'Undone';
        undo.disabled = true;
    } revised.value = revisedText(snapshot, edits); step(3); q('export-status').textContent = ''; });
    q('analyze').addEventListener('click', () => { if (!resume.value.trim()) {
        q('input-error').textContent = 'Add résumé text before starting the review.';
        resume.focus();
        return;
    } snapshot = resume.value; q('mode').textContent = jd.value.trim() ? 'TAILORED REVIEW' : 'GENERAL REVIEW'; review = analyze(snapshot, jd.value); edits = {}; renderReview(review); renderEdits(); revised.value = snapshot; q('results').hidden = false; q('input-error').textContent = ''; step(2); q('review-title').focus(); q('results').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    revised.addEventListener('input', () => step(3));
    q('copy').addEventListener('click', async () => { try {
        await navigator.clipboard.writeText(revised.value);
        q('export-status').textContent = 'Copied revised résumé.';
    }
    catch {
        revised.select();
        q('export-status').textContent = 'Clipboard unavailable. The text is selected; press Ctrl+C or use your device’s Copy command.';
    } step(3); });
    q('download').addEventListener('click', () => { const url = URL.createObjectURL(new Blob([revised.value], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = 'resumelens-revised.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); q('export-status').textContent = 'Download started.'; step(3); });
    counts();
    step(1);
    return () => { generation++; controller?.abort(); root.replaceChildren(); };
}
