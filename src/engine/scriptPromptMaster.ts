import type { BackgroundPresetId, CharacterAsset } from '../types/puppet';
import { BACKGROUND_PRESETS } from './backgrounds';
import { BUILTIN_PROPS } from './propsCatalog';
import { getShortCharacterName } from './storyScript';

export type PromptToneId = 'lucu' | 'edukasi' | 'drama' | 'petualangan' | 'bebas';

export const PROMPT_TONES: ReadonlyArray<{ id: PromptToneId; label: string; guide: string }> = [
  { id: 'lucu', label: 'Lucu / Komedi', guide: 'Lucu, santai, penuh kejutan kocak, dialog singkat & natural.' },
  { id: 'edukasi', label: 'Edukasi', guide: 'Informatif, ramah, mudah dipahami, ada pesan positif di akhir.' },
  { id: 'drama', label: 'Drama Ringan', guide: 'Emosional ringan, ekspresif, konflik sederhana yang selesai hangat.' },
  { id: 'petualangan', label: 'Petualangan', guide: 'Seru, dinamis, sering berpindah latar dan memakai properti.' },
  { id: 'bebas', label: 'Bebas', guide: 'Sesuaikan gaya dengan ide cerita yang diminta.' },
];

export interface MasterPromptOptions {
  characters: CharacterAsset[];
  selectedCharacterIds?: string[];
  topic?: string;
  tone?: PromptToneId;
  targetLines?: number;
  openingBackground?: Exclude<BackgroundPresetId, 'custom'> | 'auto';
}

const MOVEMENT_PROMPT_LIST = [
  'berjalan',
  'berlari',
  'melompat',
  'melambai',
  'menari',
  'diam',
  'berhenti',
  'mengangguk',
  'menggeleng',
  'menunjuk',
  'duduk',
  'tepuk tangan',
  'angkat bahu',
  'tangan di dagu',
  'terjatuh',
  'membungkuk',
  'tidur',
  'gemetar',
  'hentak kaki',
  'bersorak',
  'mengendap-endap',
  'memukul',
  'menendang',
];

const EXPRESSION_PROMPT_LIST = [
  'normal',
  'senang',
  'tersenyum',
  'marah',
  'sedih',
  'terkejut',
  'berkedip',
  'tertawa',
  'menangis',
  'takut',
  'bingung',
  'berpikir',
  'malu',
  'jatuh cinta',
  'mengantuk',
  'jijik',
  'bangga',
  'kesakitan',
  'kedip sebelah',
];

const BG_PROMPT_KEYWORD: Record<string, string> = {
  depan_rumah: 'depan rumah',
  dalam_rumah: 'dalam rumah',
  ruang_tamu: 'ruang tamu',
  room: 'kamar tidur',
  dapur: 'dapur',
  kantor: 'ruang kerja',
  pinggir_jalan: 'pinggir jalan',
  pasar: 'pasar',
  warung: 'warung',
  halaman_sekolah: 'halaman sekolah',
  kelas: 'kelas sekolah',
  taman_kota: 'taman kota',
  sawah: 'sawah',
  pantai: 'pantai',
  hutan: 'hutan tropis',
  kelir: 'kelir wayang',
  night: 'malam',
  sky: 'langit siang',
  studio: 'studio gelap',
};

function getCharacterRoleHint(shortName: string): string {
  const n = shortName.toLowerCase();
  if (n.includes('polisi')) return 'alias: Polisi';
  if (n.includes('tentara')) return 'alias: TNI';
  if (n.includes('pemadam')) return 'alias: Damkar';
  if (n.includes('proyek')) return 'alias: Proyek / Tukang';
  if (n.includes('ojol')) return 'alias: Ojol';
  if (n.includes('anak sd')) return 'alias: Anak SD / Murid';
  if (n.includes('kucing')) return 'alias: Kucing / Meong';
  if (n === 'koki') return 'tulis tepat: Koki';
  return '';
}

export function buildMasterScriptPrompt(options: MasterPromptOptions): string {
  const {
    characters,
    selectedCharacterIds,
    topic = '',
    tone = 'lucu',
    targetLines = 25,
    openingBackground = 'auto',
  } = options;

  const allowedChars =
    selectedCharacterIds && selectedCharacterIds.length > 0
      ? characters.filter((c) => selectedCharacterIds.includes(c.id))
      : characters;

  const safeChars = allowedChars.length > 0 ? allowedChars : characters;
  const toneMeta = PROMPT_TONES.find((t) => t.id === tone) ?? PROMPT_TONES[0];

  const charLines = safeChars.map((c) => {
    const shortName = getShortCharacterName(c.name);
    const hint = getCharacterRoleHint(shortName);
    return `- ${shortName}${hint ? ` (${hint})` : ''}`;
  });

  const bgLines = BACKGROUND_PRESETS.map(
    (bg) => `- latar: ${BG_PROMPT_KEYWORD[bg.id] ?? bg.label.toLowerCase()}  (${bg.label})`
  );

  const vehicles = BUILTIN_PROPS.filter((p) => p.category === 'kendaraan')
    .map((p) => p.label.toLowerCase())
    .join(', ');
  const heldItems = BUILTIN_PROPS.filter((p) => p.category === 'pegangan')
    .map((p) => `${p.label.toLowerCase()}${p.supportsText ? ' (bisa teks "...")' : ''}`)
    .join(', ');
  const furniture = BUILTIN_PROPS.filter((p) => p.category === 'perabot')
    .map((p) => p.label.toLowerCase())
    .join(', ');
  const scenery = BUILTIN_PROPS.filter((p) => p.category === 'benda')
    .map((p) => p.label.toLowerCase())
    .join(', ');

  const sampleA = getShortCharacterName(safeChars[0]?.name ?? 'Budi');
  const sampleB = getShortCharacterName(safeChars[1]?.name ?? safeChars[0]?.name ?? 'Sapi Moli');

  const topicBlock = topic.trim()
    ? topic.trim()
    : '[ISI IDE / TOPIK CERITA DI SINI]';

  const openingBgKeyword =
    openingBackground !== 'auto'
      ? BG_PROMPT_KEYWORD[openingBackground] ?? openingBackground.replace(/_/g, ' ')
      : null;

  const openingBgRule = openingBgKeyword
    ? `- **BARIS KE-1 WAJIB**: \`latar: ${openingBgKeyword}\` (harus muncul paling awal sebelum karakter masuk!).`
    : '- **BARIS KE-1 WAJIB**: `latar: <lokasi awal>` sesuai kebutuhan cerita (contoh: `latar: hutan tropis` atau `latar: depan rumah`).';

  const exampleOpeningBg = openingBgKeyword ?? 'hutan tropis';
  const meetCandidate =
    safeChars.find((c) => getShortCharacterName(c.name).toLowerCase().includes('petani')) ??
    safeChars[1] ??
    safeChars[0];
  const sampleMeet = getShortCharacterName(meetCandidate?.name ?? 'Petani');

  return `Kamu adalah penulis naskah khusus untuk aplikasi **Personal 2D/2.5D Puppet Studio**.
Tugasmu: buat naskah siap tempel yang 100% sesuai aturan parser aplikasi agar setiap baris terbaca otomatis tanpa error.

# 1. ATURAN WAJIB (JANGAN DILANGGAR)
- **Panggung selalu dimulai dalam kondisi KOSONG TOTAL** (0 karakter, 0 properti). Hanya karakter yang kamu sebut yang akan masuk ke panggung.
${openingBgRule}
- **Tulis HANYA isi naskah** di dalam satu blok teks polos. Tanpa judul, tanpa pembuka/penutup, tanpa nomor urut, tanpa bullet, tanpa **bold**, tanpa narasi dalam tanda kurung \`(...)\`.
- **1 baris = 1 adegan.**
- **DILARANG memanggil karakter, latar, atau properti di luar daftar resmi di bawah.**
- **Jangan gunakan kata sambung** \`lalu\`, \`kemudian\`, \`setelah itu\`, atau tanda titik koma \`;\` dalam satu baris aksi/dialog karena parser akan memotong baris tersebut.
- Saat latar berganti (\`latar: ...\`), properti yang ditinggal/diparkir otomatis dibersihkan, sedangkan properti yang sedang dipegang/dinaiki karakter tetap terbawa.
- Untuk memunculkan benda di panggung, **tulis kata \`munculkan\`** (JANGAN \`memunculkan\`).
- Dialog WAJIB memakai format: \`NamaKarakter: "Kalimat dialog"\` (kalimat singkat, enak diucapkan 1–2 detik agar tempo cepat & hidup).
- Jika ingin karakter mengganti teks banner/spanduk, gunakan format: \`NamaKarakter membawa banner demo "TEKS SINGKAT"\`.
- Jangan mencampur 2 properti atau 2 latar dalam 1 baris yang sama.
- Jika berganti lokasi, **taruh perintah \`latar: ...\` di baris sendiri** sebelum adegan di lokasi itu dimulai.

# 2. KARAKTER YANG BOLEH DIPAKAI (HANYA DAFTAR INI)
${charLines.join('\n')}

# 3. LATAR BELAKANG YANG TERSEDIA (TARUH 1 BARIS SENDIRI)
${bgLines.join('\n')}

# 4. PROPERTI 2D/2.5D YANG TERSEDIA (HANYA DAFTAR INI)
- **Kendaraan** (naik/datang & turun): ${vehicles}
- **Pegangan** (pegang/bawa & taruh/lepas): ${heldItems}
- **Perabot** (duduk/berdiri atau munculkan): ${furniture}
- **Benda Panggung** (munculkan): ${scenery}

# 5. POLA PERINTAH RESMI PARSER
- **Ganti latar**: \`latar: nama_latar\`
- **Dialog**: \`Nama: "Kalimat"\` (bisa ditambah ekspresi/gerakan di depan titik dua, contoh: \`${sampleA} senang: "Halo!"\`)
- **Mendekat / Menjauh / Menghadap**:
  - \`${sampleA} mendekati ${sampleB}\`
  - \`${sampleA} menjauhi ${sampleB}\`
  - \`${sampleA} menghadap ${sampleB}\`
- **Posisi panggung**: \`${sampleA} ke kiri\`, \`${sampleA} ke kanan\`, \`${sampleA} ke tengah\`
- **Kendaraan** (arah masuk opsional: \`dari kiri\` atau \`dari kanan\`):
  - \`${sampleA} datang mengendarai sepeda motor dari kanan\`
  - \`${sampleA} turun dari sepeda motor\`
  - \`${sampleA} datang mengendarai mobil dari kiri\`
  - \`${sampleA} turun dari mobil\`
- **Duduk / Berdiri di perabot**:
  - \`${sampleA} duduk di kursi\`
  - \`${sampleA} berdiri dari kursi\`
- **Pegang / Bawa / Taruh properti**:
  - \`${sampleA} membawa banner demo "TEKS PENDEK"\`
  - \`${sampleA} memegang pedang\`
  - \`${sampleA} taruh pedang\`
- **Munculkan benda di panggung**:
  - \`munculkan api unggun\`
  - \`munculkan meja\`

# 6. KATA KUNCI GERAKAN & EKSPRESI RESMI
- **Gerakan**: ${MOVEMENT_PROMPT_LIST.join(', ')}
- **Ekspresi**: ${EXPRESSION_PROMPT_LIST.join(', ')}

# 7. CONTOH FORMAT OUTPUT YANG BENAR
latar: ${exampleOpeningBg}
${sampleA} berjalan
${sampleA} berhenti bertemu ${sampleMeet}
${sampleA}: "Halo, sedang apa di sini?"
${sampleMeet} melambai
${sampleMeet}: "Lagi jalan santai, ayo ikut!"
${sampleA} tertawa
latar: depan rumah
${sampleA} datang mengendarai sepeda motor dari kanan
${sampleA} turun dari sepeda motor
${sampleB} membawa banner demo "HALO SEMUA!"
${sampleB}: "Akhirnya kamu datang!"
latar: pantai
${sampleB} duduk di kursi
${sampleA} memegang payung
${sampleA} melambai

# 8. TUGASMU SEKARANG
- **Ide / Topik Cerita**: ${topicBlock}
- **Gaya Cerita**: ${toneMeta.label} — ${toneMeta.guide}
- **Latar Awal Wajib (Baris 1)**: ${openingBgKeyword ? `latar: ${openingBgKeyword}` : 'pilih latar awal yang paling cocok dengan cerita'}
- **Panjang Naskah**: sekitar ${targetLines} baris (variasikan pergantian latar, properti, ekspresi, gerakan, dan dialog singkat).
- Langsung keluarkan naskah sesuai aturan di atas tanpa penjelasan tambahan.`;
}
