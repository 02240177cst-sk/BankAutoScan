import { Draft, Fields } from './types';
import { emptyFields, FIELD_DEFS } from './validation';

// ---------- Demo mode: three sample forms ----------
const sample = (confidence: number, f: Fields): Draft => {
  const fields = { ...emptyFields(), ...f };
  return { formId: fields.cid, confidence, fields, photos: ['demo', 'demo'] };
};

export const SAMPLES: Draft[] = [
  sample(0.994, {
    salutation: 'Mr.', gender: 'Male', fullName: 'Tashi Dorji', dob: '14/08/1995', nationality: 'Bhutanese',
    idType: 'CID', cid: '10901000123', issuedOn: '10/03/2018', expiresOn: '09/03/2028',
    phone: '17382947', email: 'tashi.dorji@example.com', taxPayerNo: 'TPN-48213', education: 'Graduate',
    houseNo: 'H-42', thramNo: '1234', village: 'Chang', gewog: 'Chang', dzongkhag: 'Thimphu',
    employment: 'Employed', employeeId: 'EMP-2041', organization: 'Sample College, Thimphu', designation: 'Lecturer',
    sourceIncome: 'Salary', salaryRange: '300,001-500,000',
    maritalStatus: 'Married', spouseName: 'Pema Lhamo', spouseCid: '11205003456', spousePhone: '77210448',
    spouseEducation: 'Graduate', spouseEmployment: 'Teacher', children: '2',
  }),
  sample(0.981, {
    salutation: 'Mr.', gender: 'Male', fullName: 'Karma Wangchuk', dob: '03/02/1998', nationality: 'Bhutanese',
    idType: 'CID', cid: '10710009876', issuedOn: '21/06/2019', expiresOn: '20/06/2029',
    phone: '77210448', email: 'karma.w@example.com', education: 'Post Graduate',
    houseNo: 'H-7', thramNo: '908', village: 'Samtengang', gewog: 'Shengana', dzongkhag: 'Punakha',
    employment: 'Self Employed', organization: 'Karma Crafts, Punakha', designation: 'Owner',
    sourceIncome: 'Other', salaryRange: '100,001-300,000', maritalStatus: 'Single',
  }),
  // Deliberately flawed (10-digit CID, short phone, bad email) to show the "needs review" path.
  sample(0.91, {
    salutation: 'Miss', gender: 'Female', fullName: 'Sonam Choden', dob: '11/09/1992', nationality: 'Bhutanese',
    idType: 'CID', cid: '1130500234', phone: '1721', email: 'sonam@example',
    dzongkhag: 'Paro', employment: 'Employed', organization: 'Sample Hospital, Paro',
    sourceIncome: 'Salary', salaryRange: '100,001-300,000', maritalStatus: 'Single',
  }),
];

let cursor = 0;
export const nextSample = (): Draft => {
  const s = SAMPLES[cursor % SAMPLES.length];
  cursor += 1;
  return { ...s, fields: { ...s.fields }, photos: [...s.photos] };
};

export const emptyDraft = (): Draft => ({
  formId: `FORM-${Date.now()}`, confidence: 0, fields: emptyFields(), photos: [null, null],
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
  body.append('isTable', 'true');            // the form is a table: keep it line by line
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

// Every label phrase on the form. Used to split lines where two cells ended up side by side.
const EXTRA_LABELS = [
  'permanent\\s*address', 'employment\\s*&\\s*correspondence\\s*address',
  'if\\s*unemployed\\s*provide\\s*guardian\\s*details', 'salutation', 'gender', 'nationality',
  'id\\s*type', 'education\\s*:', 'employment\\s*:', 'marital\\s*status', 'dependents',
  'source\\(?s?\\)?\\s*of\\s*income', 'gross\\s*annual\\s*salary', 'spouse\\s*details', 'others\\s*:',
];
const LABEL_SOURCES = [
  ...FIELD_DEFS.filter((d) => d.ocr).map((d) => d.ocr!.source.replace(/^\^/, '')),
  ...EXTRA_LABELS,
];
const SPLIT_AT = new RegExp('\\b(?:' + LABEL_SOURCES.join('|') + ')', 'gi');
const LABEL_START = new RegExp('^\\b(?:' + LABEL_SOURCES.join('|') + ')', 'i');

const clean = (s: string) =>
  s.replace(/\(?\s*dd\s*\/\s*mm\s*\/\s*yyyy\s*\)?/gi, '')
   .replace(/\.{2,}/g, '')
   .replace(/^[\s:.\-–]+/, '')
   .trim();

// Finds the label, then takes the rest of the line, or the next line if it is not a label.
function grab(lines: string[], label: RegExp, nth: number): string {
  let seen = 0;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(label);
    if (!m) continue;
    if (seen++ < nth) continue;
    const rest = clean(lines[i].slice((m.index ?? 0) + m[0].length));
    if (rest) return rest;
    const next = lines[i + 1] ?? '';
    return LABEL_START.test(next) ? '' : clean(next);
  }
  return '';
}

// Reads every text field that lives on the given page.
export function parsePage(text: string, page: 1 | 2): Fields {
  const lines = text
    .replace(SPLIT_AT, (m) => '\n' + m)
    .split('\n').map((l) => l.trim()).filter(Boolean);
  const out: Fields = {};
  for (const d of FIELD_DEFS) {
    if (d.page !== page || !d.ocr) continue;
    const raw = grab(lines, d.ocr, d.nth ?? 0);
    out[d.key] = d.norm ? d.norm(raw) : raw;
  }
  return out;
}

// Adds one scanned page to the form being built.
export function mergePage(prev: Draft | null, page: 1 | 2, text: string, uri: string): Draft {
  const base = prev ?? emptyDraft();
  const fields = { ...base.fields, ...parsePage(text, page) };
  const photos = [...base.photos];
  photos[page - 1] = uri;
  return {
    formId: /^\d{11}$/.test(fields.cid) ? fields.cid : base.formId,
    confidence: 0,     // OCR.space gives no score, so a person always checks the result
    fields,
    photos,
  };
}