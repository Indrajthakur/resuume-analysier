export const MAX_TEXT = 60000;
export const MAX_BYTES = 5 * 1024 * 1024;
const headings = /^(summary|profile|objective|education|academic background|experience|work experience|professional experience|employment|projects|personal projects|academic projects|skills|technical skills|certifications|volunteering|volunteer experience|activities|coursework|training|achievements|awards|publications|languages|interests)\s*:?$/i;
const bullet = /^\s*(?:[•●▪◦*–—-]|\d+[.)])\s+/;
const strip = (s) => s.replace(bullet, '').trim();
const norm = (s) => strip(s).toLowerCase().replace(/[^\p{L}\p{N}+#.]+/gu, ' ').trim();
const negative = /\b(?:no experience|not familiar|not proficient|never used|no knowledge|lack(?:ing)?|haven't used|not experienced|without experience|not yet|no prior|zero experience|no\s+(?:[a-z+#.]+\s+){0,3}(?:experience|skills?|knowledge)|not used|not learned|no\s+access)\b/i;
const action = /\b(?:built|created|developed|designed|implemented|analyzed|analysed|tested|organized|organised|coordinated|managed|led|supported|documented|delivered|resolved|maintained|taught|trained|wrote|automated|researched|assisted|prepared|processed|reviewed|reconciled|deployed|tracked|improved|reduced|increased|completed|facilitated|presented|used|handled|served)\b/i;
const scope = /\b(?:expert|world[- ]class|best[- ]in[- ]class|guru|rockstar|ninja|master(?:ed|y)?|guaranteed|unparalleled|industry[- ]leading|exceptional|highly skilled|extensive experience|flawless)\b/i;
const filler = /\b(?:hardworking|hard-working|dynamic individual|results[- ]driven|self[- ]motivated|go[- ]getter|team player|synergy|think outside the box|detail[- ]oriented|passionate professional|excellent communication skills)\b/i;
const privateDetail = /^(?:marital status|religion|caste|date of birth|dob|father'?s name|mother'?s name|passport number|aadhaar|aadhar|national id|gender)\s*[:\-]/i;
const skillAliases = [
    ['javascript', ['javascript', 'js']], ['typescript', ['typescript', 'ts']], ['react', ['react', 'react.js', 'reactjs']], ['next.js', ['next.js', 'nextjs']], ['node.js', ['node.js', 'nodejs']], ['html', ['html', 'html5']], ['css', ['css', 'css3']], ['python', ['python']], ['sql', ['sql', 'postgresql', 'mysql', 'sqlite']], ['excel', ['excel', 'microsoft excel', 'ms excel']], ['power bi', ['power bi', 'powerbi']], ['tableau', ['tableau']], ['git', ['git', 'github']], ['figma', ['figma']], ['customer service', ['customer service', 'customer support']], ['data analysis', ['data analysis', 'data analytics']], ['data visualization', ['data visualization', 'data visualisation']], ['communication', ['communication', 'communicated']], ['project management', ['project management']], ['leadership', ['leadership', 'led a team', 'team lead']], ['teamwork', ['teamwork', 'collaborated', 'team collaboration']], ['documentation', ['documentation', 'documented']], ['testing', ['testing', 'tested', 'test cases']], ['research', ['research', 'researched']], ['clinical research', ['clinical research', 'clinical trials']], ['pharmacovigilance', ['pharmacovigilance', 'drug safety']], ['gcp', ['gcp', 'good clinical practice']], ['c++', ['c++']], ['c#', ['c#']], ['java', ['java']], ['aws', ['aws', 'amazon web services']], ['docker', ['docker']], ['kubernetes', ['kubernetes']], ['rest api', ['rest api', 'restful api']], ['agile', ['agile', 'scrum']], ['accounting', ['accounting']], ['inventory', ['inventory', 'stock control']], ['bachelor', ['bachelor', 'b.tech', 'btech', 'b.sc', 'bsc', 'bachelor’s', 'bachelor\'s']], ['master degree', ['master’s degree', 'master\'s degree', 'master of', 'm.tech', 'mtech', 'm.sc', 'msc', 'mba', 'm.pharm']]
];
function has(s, word) { const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp(`(^|[^\\p{L}\\p{N}_+#])${esc}(?=$|[^\\p{L}\\p{N}_+#])`, 'iu').test(s); }
const concepts = (s) => skillAliases.filter(([, a]) => a.some(w => has(s, w))).map(([name]) => name);
const stop = new Set('a an the and or of in to for with on at as is are be by from that this your our you we will must should have has minimum required preferred desirable qualification qualifications skills skill experience knowledge familiarity ability strong excellent good proficient proficiency working relevant related equivalent demonstrated demonstrate including plus years year role candidate ability able fictional sample'.split(' '));
function terms(s) { return [...new Set((s.toLowerCase().match(/[\p{L}\p{N}+#.]+/gu) || []).filter(w => w.length > 2 && !stop.has(w) && !/^\d/.test(w)))]; }
function linesOf(text) { let section = ''; return text.split(/\r?\n/).map((original, id) => { const value = original.trim(); if (headings.test(value))
    section = value.replace(/:$/, ''); return { id, original, value, section, heading: headings.test(value) }; }).filter(x => x.value); }
function requirementLines(jd) { let group = 'Unspecified'; const result = []; for (const raw of jd.split(/\r?\n/)) {
    let line = strip(raw);
    if (!line)
        continue;
    if (/^(?:responsibilities|about (?:us|the role)|benefits|job description|what you(?:'|’)ll do|role overview)\s*:?$/i.test(line)) {
        group = 'Unspecified';
        continue;
    }
    const h = line.match(/^(required(?: qualifications| skills| experience)?|minimum qualifications|must[- ]have(?:s)?|requirements|essential(?: skills)?|preferred(?: qualifications| skills| experience)?|nice[- ]to[- ]have|desirable(?: qualifications)?|bonus(?: skills)?|optional)\s*(?::\s*(.*))?$/i);
    if (h) {
        group = /preferred|nice|desirable|bonus|optional/i.test(h[1]) ? 'Preferred' : 'Required';
        line = h[2] || '';
        if (!line)
            continue;
    }
    const explicit = /\b(?:preferred|desirable|nice to have|a plus|bonus|optional)\b/i.test(line) ? 'Preferred' : /\b(?:required|must|essential|minimum)\b/i.test(line) ? 'Required' : group;
    if (line.length >= 2)
        result.push({ requirement: line, group: explicit });
} return result.slice(0, 100); }
export function matchRequirements(resume, jd) {
    const rows = linesOf(resume).filter(x => !x.heading && !negative.test(x.value)).map(r => ({ ...r, concepts: concepts(r.value) }));
    return requirementLines(jd).map(({ requirement, group }) => {
        const cs = concepts(requirement);
        const words = terms(requirement).filter(w => !skillAliases.some(([name, a]) => cs.includes(name) && a.some(v => v.toLowerCase().split(/\s+/).includes(w))));
        const duration = /\b\d+\s*\+?\s*(?:years?|yrs?|months?)\b/i.test(requirement);
        const cert = /\b(?:certified|certification|license|licence|licensed)\b/i.test(requirement);
        const complex = /\b(?:or|including|such as|advanced|expert|professional|commercial|production|fluent|senior|degree|bachelor|master)\b/i.test(requirement);
        const candidates = rows.map(r => { const hits = cs.filter(c => r.concepts.includes(c)); const lexical = words.filter(w => has(r.value, w)); return { r, hits, lexical, score: hits.length * 5 + lexical.length }; }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
        const best = candidates[0];
        if (!best)
            return { requirement, group, status: 'Not evidenced', reason: 'No clear matching excerpt was found by these rules. This does not establish that you lack the qualification.' };
        const direct = cs.length > 0 && best.hits.length === cs.length && words.length === 0 && !duration && !cert && !complex;
        const exact = norm(requirement) === norm(best.r.value) && !duration && !cert && !complex;
        const substantive = action.test(best.r.value) || /education|coursework|certification/i.test(best.r.section);
        const supported = (direct || exact) && substantive;
        return { requirement, group, status: supported ? 'Supported' : 'Partial', excerpt: best.r.value, reason: supported ? 'A matching excerpt gives direct textual evidence; this is not independent verification.' : duration ? 'Related wording found, but the required duration is not verified by these rules.' : cert ? 'Related wording found; the credential itself needs manual verification.' : complex ? 'Related wording found; alternatives, scope or level need manual review.' : !substantive ? 'Related wording appears, but context or demonstrated use needs review.' : 'Related wording found; the complete requirement is not established.' };
    });
}
export function analyze(resume, jd = '') {
    const tooMuch = [], missing = [], keep = [], structure = [], suggestions = [];
    const rows = linesOf(resume);
    const seen = new Set();
    const add = (arr, title, why, example, priority, excerpt) => arr.push({ title, why, example, priority, excerpt });
    if (!rows.some(r => /@[^\s]+\.[a-z]{2,}/i.test(r.value)))
        add(structure, 'Check contact details', 'No email-shaped text was detected. It may have been omitted or scrambled.', 'Add your professional email if appropriate for this application.', 70);
    if (!rows.some(r => r.heading))
        add(structure, 'Use recognizable section headings', 'No standard standalone section heading was detected. This is a text-structure check, not an ATS simulation.', 'Use headings such as Education, Projects, Skills or Experience.', 86);
    if (/\uFFFD|\u0000/.test(resume) || rows.some(r => /(?:\S\s+){12,}\S/.test(r.value) && r.value.split(/\s+/).filter(w => w.length === 1).length > 9))
        add(structure, 'Review possible extraction damage', 'Replacement characters or many separated characters may indicate scrambled extraction.', 'Compare the editable preview against your original file and correct the text.', 100);
    if (rows.some(r => r.value.length > 350))
        add(structure, 'Break up dense text', 'At least one long line may be difficult to scan or may reflect merged extraction.', 'Check the original, then split distinct achievements onto separate lines.', 62, rows.find(r => r.value.length > 350)?.value);
    for (const r of rows) {
        if (r.heading)
            continue;
        const key = norm(r.value);
        if (key.length > 12 && seen.has(key)) {
            add(tooMuch, 'Remove repeated content', 'This line repeats an earlier normalized line. Keep the stronger placement.', 'Remove this duplicate line; retain the earlier occurrence.', 90, r.value);
            suggestions.push({ id: r.id, original: r.original, suggested: '', reason: 'Remove exact/normalized duplicate.' });
            continue;
        }
        seen.add(key);
        if (privateDetail.test(r.value)) {
            add(tooMuch, 'Review potentially irrelevant personal details', 'Sensitive personal details are usually unnecessary unless the application explicitly requests them.', 'Remove this line if it is not required.', 55, r.value);
            suggestions.push({ id: r.id, original: r.original, suggested: '', reason: 'Optional removal of personal details; verify application requirements.' });
            continue;
        }
        if (scope.test(r.value)) {
            add(tooMuch, 'Substantiate broad claims', 'The wording asserts a level or scope that cannot be established from this line alone. Other evidence may exist.', 'Describe a real project, task or outcome that supports the claim; otherwise use narrower wording.', 95, r.value);
        }
        if (filler.test(r.value))
            add(tooMuch, 'Replace generic or jargon-heavy wording', 'A generic descriptor is less informative than a concrete action.', 'Describe a specific task you completed, the method used and the actual result if known.', 73, r.value);
        if (/\b(?:responsible for|tasked with)\b/i.test(r.value) && !scope.test(r.value)) {
            add(missing, 'Clarify your contribution', 'This responsibility describes an assignment, not necessarily what you did.', 'What did you actually complete? Add the real action, context and outcome if known.', 76, r.value);
        }
        if (action.test(r.value) && r.value.length >= 28 && !negative.test(r.value) && !scope.test(r.value)) {
            const c = concepts(r.value);
            add(keep, 'Keep concrete evidence', 'The line describes an action' + (c.length ? ' and a relevant method or skill' : '') + '. Preserve the factual context when editing.', 'Keep the original action and any verified result; only tailor the emphasis.', 50 + (c.length ? 5 : 0), r.value);
        }
        const cleaned = r.original.replace(/\b(?:very|really)\s+(?=\w)/gi, '');
        if (cleaned !== r.original && !suggestions.some(s => s.id === r.id))
            suggestions.push({ id: r.id, original: r.original, suggested: cleaned, reason: 'Remove a filler intensifier without adding a fact.' });
    }
    if (!rows.some(r => !r.heading && action.test(r.value) && r.value.length >= 28))
        add(missing, 'Add evidence of what you have done', 'The rules did not find a clear action-based line. Coursework, volunteering, projects and part-time work count.', 'What did you build, support, research or deliver? Add only an activity you actually completed.', 88);
    if (!rows.some(r => /education|experience|project|coursework|volunteer/i.test(r.section)))
        add(missing, 'Add useful context if available', 'No common evidence section was detected. This may be a heading or extraction issue.', 'If you have relevant coursework, projects, employment or volunteering, add the actual details under a clear heading.', 68);
    const matches = jd.trim() ? matchRequirements(resume, jd) : [];
    const gaps = matches.filter(m => m.group === 'Required' && m.status !== 'Supported');
    for (const m of gaps)
        add(missing, 'Review required qualification', m.status === 'Partial' ? 'There is related text, but the full requirement needs confirmation.' : 'The résumé does not clearly demonstrate this requirement; the skill may still exist.', `Requirement: ${m.requirement}. If you have real evidence, add the specific context; otherwise leave it unclaimed.`, m.status === 'Not evidenced' ? 92 : 82, m.excerpt);
    const ranked = [...tooMuch, ...missing, ...structure].sort((a, b) => b.priority - a.priority);
    const first = [];
    for (const f of ranked) {
        if (first.some(x => x.title === f.title))
            continue;
        first.push(f);
        if (first.length === 3)
            break;
    }
    const fallback = [{ title: 'Check relevance for the target role', why: 'Relevance depends on the role and the reader.', example: 'Move a genuinely relevant project or experience above less relevant material.', priority: 0 }, { title: 'Verify dates and claims', why: 'Rules cannot verify personal history or outcomes.', example: 'Compare dates, role titles and any metrics with your records.', priority: 0 }, { title: 'Proofread the extracted text', why: 'Text checks cannot verify visual layout or all extraction errors.', example: 'Compare the preview with your original résumé before exporting.', priority: 0 }];
    for (const f of fallback)
        if (first.length < 3)
            first.push(f);
    return { first, tooMuch, missing, keep: keep.slice(0, 12), structure, matches, suggestions };
}
export function revisedText(resume, edits) { return resume.split(/\r?\n/).map((line, i) => Object.prototype.hasOwnProperty.call(edits, i) ? edits[i] : line).filter((line, i) => !(Object.prototype.hasOwnProperty.call(edits, i) && line === '')).join('\n'); }
export function validateUpload(name, type, size) { const ext = name.toLowerCase().split('.').pop(); if (ext !== 'pdf' && ext !== 'docx')
    return 'Choose a PDF or DOCX file.'; const expected = ext === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'; if (type && type !== 'application/octet-stream' && type !== expected)
    return 'The file type does not match its extension.'; if (size <= 0)
    return 'This file is empty.'; if (size > MAX_BYTES)
    return 'File exceeds the 5 MB limit.'; return null; }
