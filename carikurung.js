// cari-kurung.js : mencari kurung { ( [ atau tanda ` yang tidak ditutup di app.js
// Jalankan di D:\bukutamu-apk :   node cari-kurung.js
const fs = require('fs');
const s = fs.readFileSync(process.argv[2] || 'www/app.js', 'utf8');
const lines = s.split('\n');
const MULAI = /^(const |let |var |async function |function |\$\(|document\.|\[\[|if \(|window\.)/;
const st = [];
let baris = 1, mode = 'normal', prev = '';
const lapor = (o, alasan) => {
  console.log('\nKemungkinan penyebab: ' + alasan);
  console.log('Kurung "' + o.ch + '" dibuka di baris ' + o.baris + ' dan belum ditutup:');
  console.log('  ' + o.baris + ': ' + lines[o.baris - 1].trim().slice(0, 140));
  process.exit(1);
};
const cekAwal = (idx) => {
  if (st.length && MULAI.test(s.slice(idx, idx + 20))) lapor(st[0], 'sebuah pernyataan baru dimulai di baris ' + baris + ', padahal blok ini belum ditutup.');
};
for (let i = 0; i < s.length; i++) {
  const c = s[i], n = s[i + 1];
  if (c === '\n') { baris++; if (mode === 'normal') cekAwal(i + 1); continue; }
  if (mode === 'normal') {
    if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; i--; continue; }
    if (c === '/' && n === '*') { const e = s.indexOf('*/', i + 2); for (let k = i; k < (e < 0 ? s.length : e); k++) if (s[k] === '\n') baris++; i = e < 0 ? s.length : e + 1; continue; }
    if (c === "'" || c === '"') {
      const q = c; i++;
      while (i < s.length && s[i] !== q) { if (s[i] === '\\') i++; if (s[i] === '\n') baris++; i++; }
      prev = 'x'; continue;
    }
    if (c === '`') { mode = 'tpl'; continue; }
    if (c === '/' && (prev === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prev))) {
      i++; let kelas = false;
      while (i < s.length && (s[i] !== '/' || kelas)) { if (s[i] === '\\') i++; else if (s[i] === '[') kelas = true; else if (s[i] === ']') kelas = false; i++; }
      prev = 'x'; continue;
    }
    if ('{(['.includes(c)) { st.push({ ch: c, baris }); prev = c; continue; }
    if ('})]'.includes(c)) {
      const top = st.pop();
      if (c === '}' && top && top.ch === '${') { mode = 'tpl'; continue; }
      const cocok = { '}': '{', ')': '(', ']': '[' }[c];
      if (!top || top.ch !== cocok) { console.log('\nKurung penutup "' + c + '" di baris ' + baris + ' tidak punya pasangan yang cocok:\n  ' + baris + ': ' + lines[baris - 1].trim().slice(0, 140)); process.exit(1); }
      prev = c; continue;
    }
    if (!/\s/.test(c)) prev = /[\w$]/.test(c) ? 'x' : c;
  } else if (mode === 'tpl') {
    if (c === '\\') { i++; continue; }
    if (c === '`') { mode = 'normal'; prev = 'x'; continue; }
    if (c === '$' && n === '{') { st.push({ ch: '${', baris }); mode = 'normal'; prev = '{'; i++; continue; }
  }
}
if (st.length) lapor(st[0], 'file berakhir tetapi blok ini belum ditutup.');
if (mode === 'tpl') console.log('\nTanda ` (template) dibuka tetapi tidak ditutup.');
else console.log('Semua kurung seimbang. Tidak ada yang tidak ditutup.');