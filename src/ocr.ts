import { Draft, Fields, PageNo } from './types';
import { emptyFields, FIELD_DEFS, PAGE_COUNT } from './validation';

// ---------- Demo mode: three sample forms (each has 5 pages) ----------
const sample = (confidence: number, f: Fields): Draft => {
  const fields = { ...emptyFields(), ...f };
  return { formId: fields.cid, confidence, fields, photos: Array.from({ length: PAGE_COUNT }, () => 'demo') };
};

export const SAMPLES: Draft[] = [
  sample(0.994, {
    // page 1: saving account opening form
    branch: 'Thimphu', accDate: '15/12/2026', accName: 'Tashi Dorji',
    accountType: 'Normal Savings', currency: 'Nu.', modeOfOperation: 'Single',
    smsMobile: '17382947', mPay: 'Yes', internetBanking: 'Yes', atmCard: 'Yes', chequeBook: 'No',
    // page 2: nominee declaration
    nom1Name: 'Pema Lhamo', nom1Dob: '02/05/1996', nom1Relation: 'Wife', nom1Cid: '11205003456',
    nom1Phone: '77210448', nom1Pct: '100',
    // page 3: customer information
    salutation: 'Mr.', gender: 'Male', fullName: 'Tashi Dorji', dob: '14/08/1995', nationality: 'Bhutanese',
    idType: 'CID', cid: '10901000123', issuedOn: '10/03/2018', expiresOn: '09/03/2028',
    phone: '17382947', email: 'tashi.dorji@example.com', taxPayerNo: 'TPN-48213', education: 'Graduate',
    houseNo: 'H-42', thramNo: '1234', village: 'Chang', gewog: 'Chang', dzongkhag: 'Thimphu',
    employment: 'Employed', employeeId: 'EMP-2041', organization: 'Royal Thimphu College, Thimphu', designation: 'Lecturer',
    // page 4: income and spouse
    sourceIncome: 'Salary', salaryRange: '300,001-500,000',
    maritalStatus: 'Married', spouseName: 'Pema Lhamo', spouseCid: '11205003456', spousePhone: '77210448',
    spouseEducation: 'Graduate', spouseEmployment: 'Teacher', children: '2',
    // page 5: declaration
    declName: 'Tashi Dorji', declDate: '15/12/2026', signed: 'Signed',
  }),
  sample(0.981, {
    branch: 'Punakha', accDate: '15/12/2026', accName: 'Karma Wangchuk',
    accountType: 'Normal Savings', currency: 'Nu.', modeOfOperation: 'Any One',
    jh1Name: 'Pema Wangmo', jh1Cid: '10805001234', jh1Bnb: 'Yes', jh1Acc: '100200300',
    smsMobile: '77210448', mPay: 'Yes', internetBanking: 'No', atmCard: 'Yes', chequeBook: 'No',
    nom1Name: 'Dorji Wangchuk', nom1Dob: '10/10/1960', nom1Relation: 'Father', nom1Cid: '10102000123',
    nom1Phone: '17111222', nom1Pct: '60',
    nom2Name: 'Sonam Wangmo', nom2Dob: '12/12/1965', nom2Relation: 'Mother', nom2Cid: '10102000456',
    nom2Phone: '17333444', nom2Pct: '40',
    salutation: 'Mr.', gender: 'Male', fullName: 'Karma Wangchuk', dob: '03/02/1998', nationality: 'Bhutanese',
    idType: 'CID', cid: '10710009876', issuedOn: '21/06/2019', expiresOn: '20/06/2029',
    phone: '77210448', email: 'karma.w@example.com', education: 'Post Graduate',
    houseNo: 'H-7', thramNo: '908', village: 'Samtengang', gewog: 'Shengana', dzongkhag: 'Punakha',
    employment: 'Self Employed', organization: 'Karma Crafts, Punakha', designation: 'Owner',
    sourceIncome: 'Other', salaryRange: '100,001-300,000', maritalStatus: 'Single',
    declName: 'Karma Wangchuk', declDate: '15/12/2026', signed: 'Signed',
  }),
  // Deliberately flawed (10-digit CIDs, short phone, bad email) to show the "needs review" path.
  sample(0.91, {
    branch: 'Paro', accDate: '15/12/2026', accName: 'Sonam Choden',
    accountType: 'Pensioners Savings', currency: 'Nu.', modeOfOperation: 'Any Two',
    jh1Name: 'Dorji Wangmo', jh1Cid: '1080500123', jh1Bnb: 'No', smsMobile: '171',
    mPay: 'No', internetBanking: 'No', atmCard: 'Yes', chequeBook: 'Yes',
    nom1Name: 'Dorji Wangmo', nom1Dob: '01/01/1990', nom1Relation: 'Sister', nom1Cid: '1130500999',   // 10-digit CID
    nom1Phone: '17555666', nom1Pct: '150',                                                            // over 100 %
    salutation: 'Miss', gender: 'Female', fullName: 'Sonam Choden', dob: '11/09/1992', nationality: 'Bhutanese',
    idType: 'CID', cid: '1130500234', phone: '1721', email: 'sonam@example',
    dzongkhag: 'Paro', employment: 'Employed', organization: 'Sample Hospital, Paro',
    sourceIncome: 'Salary', salaryRange: '100,001-300,000', maritalStatus: 'Single',
    declName: 'Sonam Choden', declDate: '31/02/2026',     // impossible date, and no signature ticked
  }),
];

let cursor = 0;
export const nextSample = (): Draft => {
  const s = SAMPLES[cursor % SAMPLES.length];
  cursor += 1;
  return { ...s, fields: { ...s.fields }, photos: [...s.photos] };
};

export const emptyDraft = (): Draft => ({
  formId: `FORM-${Date.now()}`,
  confidence: 0,
  fields: emptyFields(),
  photos: Array.from({ length: PAGE_COUNT }, () => null),
});

// ---------- Live mode: OCR.space (one call per page) ----------
export async function ocrText(base64: string, apiKey: string): Promise<string> {
  // The free plan rejects files over 1 MB.
  if (base64.length * 0.75 > 1024 * 1024) {
    throw new Error('Photo is over the 1 MB free limit. Move the camera a little farther back and try again.');
  }
  const body = new FormData();
  body.append('base64Image', `data:image/jpeg;base64,${base64}`);
  body.append('language', 'eng');
  body.append('OCREngine', '2');
  body.append('scale', 'true');
  body.append('isTable', 'true');            // the forms are tables: keep them line by line
  body.append('detectOrientation', 'true');

  const res = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    headers: { apikey: apiKey },
    body,
  });
  const json = await res.json();

  if (json.IsErroredOnProcessing) {
    const msg = Array.isArray(json.ErrorMessage) ? json.ErrorMessage.join(' ') : String(json.ErrorMessage ?? 'OCR failed');
    throw new Error(msg);
  }
  const text: string = (json.ParsedResults ?? []).map((r: any) => r.ParsedText ?? '').join('\n');
  if (!text.trim()) throw new Error('No text found. Try again with better light.');
  console.log('OCR TEXT >>>\n' + text + '\n<<< END OCR TEXT');   // handy for tuning the labels
  return text;
}

// ---------- Reading the fields (upper/lower case does not matter) ----------

// Label phrases that are not fields themselves, per page. Used to split lines where two
// cells ended up side by side, and to know where a value stops.
const EXTRA_LABELS: Record<PageNo, string[]> = {
  1: [
    'customer\\s*detail', 'account\\s*type', 'currency', 'mode\\s*of\\s*operation',
    'joint\\s*holder\\s*details', 'joint\\s*holder\\s*[1-5]\\s*:', 'facilities\\s*required',
    'cid\\s*no\\.?', 'has\\s*bnb', 'for\\s*sms\\s*alert',
    '(?:\\d\\.\\s*)?mpay', '(?:\\d\\.\\s*)?internet\\s*banking', '(?:\\d\\.\\s*)?atm\\s*\\/?\\s*debit\\s*card',
    '(?:\\d\\.\\s*)?cheque\\s*book',
  ],
  2: ['nominee\\s*declaration', 'nominee\\s*[1-3]\\s*:?'],
  3: [
    'permanent\\s*address', 'employment\\s*&\\s*correspondence\\s*address',
    'if\\s*unemployed\\s*provide\\s*guardian\\s*details', 'salutation', 'gender', 'nationality',
    'id\\s*type', 'education\\s*:', 'employment\\s*:',
  ],
  4: [
    'marital\\s*status', 'dependents', 'source\\(?s?\\)?\\s*of\\s*income', 'gross\\s*annual\\s*salary',
    'spouse\\s*details', 'others\\s*:',
  ],
  5: ['signature', 'declaration', 'for\\s*office\\s*use'],
};

const labelCache: Partial<Record<PageNo, { split: RegExp; start: RegExp }>> = {};
function labelsFor(page: PageNo) {
  let c = labelCache[page];
  if (!c) {
    const src = [
      ...FIELD_DEFS.filter((d) => d.page === page && d.ocr).map((d) => d.ocr!.source.replace(/^\^/, '')),
      ...EXTRA_LABELS[page],
    ];
    c = {
      split: new RegExp('\\b(?:' + src.join('|') + ')', 'gi'),
      start: new RegExp('^\\b(?:' + src.join('|') + ')', 'i'),
    };
    labelCache[page] = c;
  }
  return c;
}

const clean = (s: string) =>
  s.replace(/\(?\s*dd\s*\/\s*mm\s*\/\s*yyyy\s*\)?/gi, '')
   .replace(/\.{2,}/g, '')
   .replace(/^[\s:.\-–]+/, '')
   .trim();

// Finds the label, then takes the rest of the line, or the next line if it is not a label.
function grab(lines: string[], label: RegExp, nth: number, start: RegExp): string {
  let seen = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(label);
    if (!m) continue;
    if (seen++ < nth) continue;
    const rest = clean(lines[i].slice((m.index ?? 0) + m[0].length));
    if (rest) return rest;
    const next = lines[i + 1] ?? '';
    return start.test(next) ? '' : clean(next);
  }
  return '';
}

// One row of the joint-holder table: "Joint Holder 1:  <name>  <11-digit CID>  Yes No  <A/c no.>"
function jointRow(lines: string[], n: number, start: RegExp) {
  const row = grab(lines, new RegExp(`^joint\\s*holder\\s*${n}\\s*:?`, 'i'), 0, start);
  const cid = row.match(/\d{11}/)?.[0] ?? '';
  const rest = row.replace(cid, ' ');
  const acc = rest.match(/\d{6,16}/)?.[0] ?? '';
  const name = rest.replace(acc, ' ').replace(/\b(yes|no)\b/gi, ' ')
    .replace(/[^A-Za-z .'-]/g, ' ').replace(/\s+/g, ' ').trim();
  return { name, cid, acc };
}

// One row of the nominee table: "Nominee 1:  <name>  <DOB>  <relation>  <11-digit CID>  <contact no.>  <% to be paid>"
const lettersOnly = (t: string) => t.replace(/[^A-Za-z .'-]/g, ' ').replace(/\s+/g, ' ').trim();
function nomineeRow(lines: string[], n: number, start: RegExp) {
  const row = grab(lines, new RegExp(`^nominee\\s*${n}\\s*:?`, 'i'), 0, start);
  const dateM = row.match(/\d{1,2}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*\d{4}/);
  const dob = dateM ? dateM[0] : '';
  const firstDigit = (t: string) => t.search(/\d/);

  let name: string;
  let after: string;
  if (dateM && dateM.index !== undefined) {              // name is everything before the date
    name = lettersOnly(row.slice(0, dateM.index));
    after = row.slice(dateM.index + dob.length);
  } else {                                               // no date found: name is the text before the first digit
    const i = firstDigit(row);
    name = lettersOnly(i < 0 ? row : row.slice(0, i));
    after = i < 0 ? '' : row.slice(i);
  }
  const cidM = after.match(/\d{11}/);
  const cut = cidM && cidM.index !== undefined ? cidM.index : (firstDigit(after) < 0 ? after.length : firstDigit(after));
  const relation = lettersOnly(after.slice(0, cut));     // the words between the date and the CID
  const cid = cidM ? cidM[0] : '';
  const tail = cidM && cidM.index !== undefined ? after.slice(cidM.index + 11) : after.slice(cut);
  const ph = tail.match(/(?:\+?\s*975\s*)?(\d{8})(?!\d)/);
  const phone = ph ? ph[1] : '';
  const pm = (ph ? tail.replace(ph[0], ' ') : tail).match(/(\d{1,3})\s*%?\s*$/);
  return { name, dob, relation, cid, phone, pct: pm ? pm[1] : '' };
}

// Reads every text field that lives on the given page.
export function parsePage(text: string, page: PageNo): Fields {
  const { split, start } = labelsFor(page);
  const lines = text
    .replace(split, (m) => '\n' + m)
    .split('\n').map((l) => l.trim()).filter(Boolean);
  const out: Fields = {};
  for (const d of FIELD_DEFS) {
    if (d.page !== page) continue;
    let raw: string;
    if (d.row) raw = jointRow(lines, d.row.n, start)[d.row.part];
    else if (d.nominee) raw = nomineeRow(lines, d.nominee.n, start)[d.nominee.col];
    else if (d.ocr) raw = grab(lines, d.ocr, d.nth ?? 0, start);
    else continue;                      // tick-box fields are set by tapping
    out[d.key] = d.norm ? d.norm(raw) : raw;
  }
  return out;
}

// Adds one scanned page to the form being built.
export function mergePage(prev: Draft | null, page: PageNo, text: string, uri: string): Draft {
  const base = prev ?? emptyDraft();
  const fields = { ...base.fields, ...(text.trim() ? parsePage(text, page) : {}) };
  const photos = [...base.photos];
  while (photos.length < PAGE_COUNT) photos.push(null);
  photos[page - 1] = uri;
  return {
    formId: /^\d{11}$/.test(fields.cid) ? fields.cid : base.formId,
    confidence: 0,     // OCR.space gives no score, so a person always checks the result
    fields,
    photos,
  };
}