import { Draft, Fields, PageNo } from './types';

// A form is auto-ready only when OCR confidence is at least this high.
export const CONF_THRESHOLD = 0.95;

export type FieldStatus = 'ok' | 'check' | 'optional';

export type FieldDef = {
  key: string;
  label: string;
  page: PageNo;
  section: string;
  icon: string;
  required?: boolean;
  options?: string[];                    // tick-box fields: chosen by tapping in Review
  ocr?: RegExp;                          // label to look for on the scanned page
  row?: { n: number; part: 'name' | 'cid' | 'acc' };   // joint-holder table row
  nominee?: { n: number; col: 'name' | 'dob' | 'relation' | 'cid' | 'phone' | 'pct' };   // nominee table row
  nth?: number;                          // 0 = first time the label appears, 1 = second...
  norm?: (v: string) => string;          // clean up what OCR read
  validate?: (v: string) => boolean;     // rule for text fields
  keyboard?: 'default' | 'email-address' | 'phone-pad' | 'number-pad' | 'numbers-and-punctuation';
};

// ---------- helpers ----------
// Fix common OCR mix-ups inside numbers (O -> 0, l/I -> 1), keep digits only.
export const fixDigits = (s: string) =>
  s.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1').replace(/\D/g, '');

const strip975 = (d: string) => (d.length === 11 && d.startsWith('975') ? d.slice(3) : d);
export const normPhone = (v: string) => {
  const d = strip975(fixDigits(v));
  return d === '975' ? '' : d;          // the form pre-prints "+975"
};
const validPhone = (v: string) => strip975(v.replace(/\D/g, '')).length === 8;   // 8 digits
const validCid = (v: string) => /^\d{11}$/.test(v.trim());                        // 11 digits
const normDate = (v: string) => v.replace(/\s+/g, '').replace(/[.\-|]/g, '/');

const YEAR = new Date().getFullYear();
const validDate = (minY: number, maxY: number) => (v: string) => {   // DD/MM/YYYY
  const m = v.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return false;
  const d = +m[1], mo = +m[2], y = +m[3];
  if (y < minY || y > maxY) return false;
  const t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d;
};
const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

// ---------- every field on the five pages ----------
export const PAGE_COUNT = 5;
export const PAGE_NAMES = [
  'Saving account opening', 'Nominee declaration', 'Customer information', 'Spouse & income', 'Name, date & signature',
];

// Boxed fields (date, SMS mobile): the printed box borders can be read as "|", so drop them
// instead of turning them into digits.
const fixBoxDigits = (v: string) => fixDigits(v.replace(/[|\[\]]/g, ' '));
const normBoxDate = (v: string) => {            // date written in boxes: 1 2 0 3 2 0 2 6
  const d = fixBoxDigits(v);
  return d.length === 8 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : normDate(v);
};
const normBoxPhone = (v: string) => {
  const d = strip975(fixBoxDigits(v));
  return d === '975' ? '' : d;
};
const normName = (v: string) => v.replace(/[^A-Za-z .'-]/g, ' ').replace(/\s+/g, ' ').trim();
const validName = (v: string) => (v.match(/[A-Za-z]/g) || []).length >= 3 && !/\d/.test(v);
const YES_NO = ['Yes', 'No'];

const JOINT_DEFS: FieldDef[] = [1, 2, 3, 4, 5].flatMap((n): FieldDef[] => {
  const section = 'Joint holders (not needed for Single)';
  return [
    { key: `jh${n}Name`, label: `Joint holder ${n} · name`, page: 1, section, icon: 'people-outline',
      row: { n, part: 'name' } },
    { key: `jh${n}Cid`, label: `Joint holder ${n} · CID (11 digits)`, page: 1, section, icon: 'card-outline',
      row: { n, part: 'cid' }, norm: fixDigits, validate: validCid, keyboard: 'number-pad' },
    { key: `jh${n}Bnb`, label: `Joint holder ${n} · has BNB A/C`, page: 1, section, icon: 'business-outline',
      options: YES_NO },
    { key: `jh${n}Acc`, label: `Joint holder ${n} · A/c no.`, page: 1, section, icon: 'document-text-outline',
      row: { n, part: 'acc' }, norm: fixDigits, keyboard: 'number-pad' },
  ];
});

// Page 2: Nominee Declaration table. Columns: name, DOB, relation, CID, contact no., % to be paid.
const NOMINEE_COLS: {
  col: 'name' | 'dob' | 'relation' | 'cid' | 'phone' | 'pct';
  key: string; label: string; icon: string;
  norm?: (v: string) => string; validate?: (v: string) => boolean; keyboard?: FieldDef['keyboard'];
}[] = [
  { col: 'name', key: 'Name', label: 'name', icon: 'person-outline', norm: normName, validate: validName },
  { col: 'dob', key: 'Dob', label: 'DOB (DD/MM/YYYY)', icon: 'calendar-outline', norm: normDate,
    validate: validDate(1900, YEAR), keyboard: 'numbers-and-punctuation' },
  { col: 'relation', key: 'Relation', label: 'relation', icon: 'git-network-outline' },
  { col: 'cid', key: 'Cid', label: 'CID (11 digits)', icon: 'card-outline', norm: fixDigits,
    validate: validCid, keyboard: 'number-pad' },
  { col: 'phone', key: 'Phone', label: 'contact no. (8 digits)', icon: 'call-outline', norm: normPhone,
    validate: validPhone, keyboard: 'phone-pad' },
  { col: 'pct', key: 'Pct', label: '% to be paid (1-100)', icon: 'pie-chart-outline', norm: fixDigits,
    validate: (v) => /^\d{1,3}$/.test(v.trim()) && +v >= 1 && +v <= 100, keyboard: 'number-pad' },
];

const NOMINEE_DEFS: FieldDef[] = [1, 2, 3].flatMap((n): FieldDef[] =>
  NOMINEE_COLS.map((c): FieldDef => ({
    key: `nom${n}${c.key}`, label: `Nominee ${n} · ${c.label}`, page: 2, section: `Nominee ${n}`,
    icon: c.icon, nominee: { n, col: c.col }, norm: c.norm, validate: c.validate, keyboard: c.keyboard,
  })));

export const FIELD_DEFS: FieldDef[] = [

  // ===== PAGE 1: Saving Account Opening Form =====
  { key: 'branch', label: 'Branch', page: 1, section: 'Account details', icon: 'business-outline', ocr: /^branch/i },
  { key: 'accDate', label: 'Date (DD/MM/YYYY)', page: 1, section: 'Account details', icon: 'calendar-outline',
    ocr: /^date\s*:/i, norm: normBoxDate, validate: validDate(YEAR - 1, YEAR + 1), keyboard: 'numbers-and-punctuation' },
  { key: 'accName', label: 'Name (account holder)', page: 1, section: 'Account details', icon: 'person-outline',
    required: true, ocr: /^name\s*:/i, norm: normName, validate: validName },
  { key: 'accountType', label: 'Account type', page: 1, section: 'Account details', icon: 'wallet-outline',
    required: true, options: ['Normal Savings', 'Pensioners Savings'] },
  { key: 'currency', label: 'Currency', page: 1, section: 'Account details', icon: 'cash-outline', options: ['Nu.'] },
  { key: 'modeOfOperation', label: 'Mode of operation', page: 1, section: 'Account details', icon: 'git-branch-outline',
    required: true, options: ['Single', 'Any One', 'Any Two', 'All'] },

  ...JOINT_DEFS,

  { key: 'smsMobile', label: 'Mobile no. for SMS alert (8 digits)', page: 1, section: 'Facilities required', icon: 'call-outline',
    ocr: /^(?:\d\.\s*)?mobile\s*no/i, norm: normBoxPhone, validate: validPhone, keyboard: 'phone-pad' },
  { key: 'mPay', label: 'mPay', page: 1, section: 'Facilities required', icon: 'phone-portrait-outline', options: YES_NO },
  { key: 'internetBanking', label: 'Internet banking', page: 1, section: 'Facilities required', icon: 'globe-outline', options: YES_NO },
  { key: 'atmCard', label: 'ATM / debit card', page: 1, section: 'Facilities required', icon: 'card-outline', options: YES_NO },
  { key: 'chequeBook', label: 'Cheque book', page: 1, section: 'Facilities required', icon: 'book-outline', options: YES_NO },

  // ===== PAGE 2: Nominee Declaration =====
  ...NOMINEE_DEFS,

  // ===== PAGE 3: Customer Information Form (Retail) =====
  { key: 'salutation', label: 'Salutation', page: 3, section: 'Personal details', icon: 'person-outline',
    options: ['Mr.', 'Miss', 'Mrs.', 'Other'] },
  { key: 'gender', label: 'Gender', page: 3, section: 'Personal details', icon: 'male-female-outline',
    options: ['Male', 'Female', 'Others'] },
  { key: 'fullName', label: 'Full name', page: 3, section: 'Personal details', icon: 'person-outline',
    required: true, ocr: /^full\s*name/i,
    norm: (v) => v.replace(/[^A-Za-z .'-]/g, ' ').replace(/\s+/g, ' ').trim(),
    validate: (v) => (v.match(/[A-Za-z]/g) || []).length >= 3 && !/\d/.test(v) },
  { key: 'dob', label: 'Date of birth (DD/MM/YYYY)', page: 3, section: 'Personal details', icon: 'calendar-outline',
    required: true, ocr: /^date\s*of\s*birth/i, norm: normDate,
    validate: validDate(1900, YEAR), keyboard: 'numbers-and-punctuation' },
  { key: 'nationality', label: 'Nationality', page: 3, section: 'Personal details', icon: 'flag-outline',
    options: ['Bhutanese', 'Other'] },

  { key: 'idType', label: 'ID type', page: 3, section: 'Identification', icon: 'card-outline',
    options: ['CID', 'Work Permit', 'Resident Permit', 'Passport', 'Green Card', 'MOHCA Letter', 'Marriage Certificate', 'Other'] },
  { key: 'cid', label: 'ID number (CID, 11 digits)', page: 3, section: 'Identification', icon: 'card-outline',
    required: true, ocr: /^id\s*number/i, norm: fixDigits,
    validate: validCid, keyboard: 'number-pad' },
  { key: 'issuedOn', label: 'Issued on (DD/MM/YYYY)', page: 3, section: 'Identification', icon: 'calendar-outline',
    ocr: /^issued\s*on/i, norm: normDate, validate: validDate(1950, YEAR), keyboard: 'numbers-and-punctuation' },
  { key: 'expiresOn', label: 'Expires on (DD/MM/YYYY)', page: 3, section: 'Identification', icon: 'calendar-outline',
    ocr: /^expires\s*on/i, norm: normDate, validate: validDate(YEAR - 1, YEAR + 60), keyboard: 'numbers-and-punctuation' },

  { key: 'phone', label: 'Mobile number (8 digits)', page: 3, section: 'Contact', icon: 'call-outline',
    required: true, ocr: /^mobile\s*number/i, nth: 0, norm: normPhone,
    validate: validPhone, keyboard: 'phone-pad' },
  { key: 'email', label: 'Email ID (leave empty if none)', page: 3, section: 'Contact', icon: 'mail-outline',
    ocr: /^e-?mail(\s*id)?/i, validate: validEmail, keyboard: 'email-address' },
  { key: 'taxPayerNo', label: 'Tax payer number', page: 3, section: 'Contact', icon: 'document-text-outline',
    ocr: /^tax\s*payer\s*number/i },
  { key: 'education', label: 'Education', page: 3, section: 'Contact', icon: 'school-outline',
    options: ['Non-Graduate', 'Graduate', 'Post Graduate', 'Other'] },

  { key: 'houseNo', label: 'House no.', page: 3, section: 'Permanent address', icon: 'home-outline', ocr: /^house\s*no/i },
  { key: 'thramNo', label: 'Thram no.', page: 3, section: 'Permanent address', icon: 'home-outline', ocr: /^thram\s*no/i },
  { key: 'village', label: 'Village', page: 3, section: 'Permanent address', icon: 'location-outline', ocr: /^village/i },
  { key: 'gewog', label: 'Gewog', page: 3, section: 'Permanent address', icon: 'location-outline', ocr: /^gewog/i },
  { key: 'dungkhag', label: 'Dungkhag', page: 3, section: 'Permanent address', icon: 'location-outline', ocr: /^dungkhag/i },
  { key: 'dzongkhag', label: 'Dzongkhag', page: 3, section: 'Permanent address', icon: 'location-outline', ocr: /^dzongkhag/i },

  { key: 'employment', label: 'Employment', page: 3, section: 'Employment', icon: 'briefcase-outline',
    options: ['Employed', 'Self Employed', 'Unemployed', 'Other'] },
  { key: 'employeeId', label: 'Employee ID (letters and numbers)', page: 3, section: 'Employment', icon: 'briefcase-outline', ocr: /^employee\s*id/i },
  { key: 'organization', label: 'Name & address of organization (letters)', page: 3, section: 'Employment', icon: 'business-outline',
    ocr: /^name\s*&\s*address\s*of\s*organi[sz]ation/i },
  { key: 'designation', label: 'Current designation', page: 3, section: 'Employment', icon: 'ribbon-outline',
    ocr: /^current\s*designation/i },

  { key: 'guardianName', label: 'Guardian name', page: 3, section: 'Guardian (if unemployed)', icon: 'people-outline', ocr: /^name\s*:/i },
  { key: 'guardianRelation', label: 'Relationship', page: 3, section: 'Guardian (if unemployed)', icon: 'people-outline', ocr: /^relationship/i },
  { key: 'guardianPhone', label: 'Guardian mobile (8 digits)', page: 3, section: 'Guardian (if unemployed)', icon: 'call-outline',
    ocr: /^mobile\s*number/i, nth: 1, norm: normPhone, validate: validPhone, keyboard: 'phone-pad' },
  { key: 'guardianCid', label: 'Guardian CID (11 digits)', page: 3, section: 'Guardian (if unemployed)', icon: 'card-outline',
    ocr: /^cid\s*number/i, norm: fixDigits, validate: validCid, keyboard: 'number-pad' },
  { key: 'guardianAddress', label: 'Guardian address', page: 3, section: 'Guardian (if unemployed)', icon: 'location-outline',
    ocr: /^address\s*:/i },

  // ===== PAGE 4: Source of income + Spouse details =====
  { key: 'sourceIncome', label: 'Source of income', page: 4, section: 'Source of income', icon: 'cash-outline',
    options: ['Salary', 'Rental', 'Other'] },
  { key: 'salaryRange', label: 'Gross annual salary', page: 4, section: 'Source of income', icon: 'cash-outline',
    options: ['0-100,000', '100,001-300,000', '300,001-500,000', '501,000-1,000,000', '1,000,001-1,500,000', '1,500,000 & Above'] },

  { key: 'maritalStatus', label: 'Marital status', page: 4, section: 'Spouse details', icon: 'heart-outline',
    options: ['Single', 'Married', 'Divorced', 'Other'] },
  { key: 'spouseName', label: 'Name of spouse', page: 4, section: 'Spouse details', icon: 'person-outline',
    ocr: /^name\s*of\s*spouse/i },
  { key: 'spouseCid', label: 'CID of spouse (11 digits)', page: 4, section: 'Spouse details', icon: 'card-outline',
    ocr: /^cid\s*of\s*spouse/i, norm: fixDigits, validate: validCid, keyboard: 'number-pad' },
  { key: 'spousePhone', label: 'Spouse mobile (8 digits)', page: 4, section: 'Spouse details', icon: 'call-outline',
    ocr: /^mobile\s*number/i, nth: 0, norm: normPhone, validate: validPhone, keyboard: 'phone-pad' },
  { key: 'spouseEducation', label: 'Education status', page: 4, section: 'Spouse details', icon: 'school-outline',
    ocr: /^education\s*status/i },
  { key: 'spouseEmployment', label: 'Employment details', page: 4, section: 'Spouse details', icon: 'briefcase-outline',
    ocr: /^employment\s*details/i },
  { key: 'children', label: 'Number of children', page: 4, section: 'Spouse details', icon: 'happy-outline',
    ocr: /^number\s*of\s*children/i, norm: fixDigits, validate: (v) => /^\d{1,2}$/.test(v.trim()), keyboard: 'number-pad' },

  // ===== PAGE 5: Customer name, date and signature =====
  { key: 'declName', label: 'Name of customer', page: 5, section: 'Customer declaration', icon: 'person-outline',
    required: true, ocr: /^(?:name\s*of\s*(?:the\s*)?customer\s*:?|customer(?:'s)?\s*name\s*:?|name\s*:)/i,
    norm: normName, validate: validName },
  { key: 'declDate', label: 'Date (DD/MM/YYYY)', page: 5, section: 'Customer declaration', icon: 'calendar-outline',
    ocr: /^date\s*:?/i, norm: normBoxDate, validate: validDate(YEAR - 1, YEAR + 1), keyboard: 'numbers-and-punctuation' },
  { key: 'signed', label: 'Customer signature (check the page 5 photo)', page: 5, section: 'Customer declaration',
    icon: 'create-outline', required: true, options: ['Signed'] },
];

export const REQUIRED_DEFS = FIELD_DEFS.filter((d) => d.required);

// Fields grouped by page and section, in form order (used by the Review screen).
export const FIELD_GROUPS: { page: PageNo; section: string; defs: FieldDef[] }[] = [];
for (const d of FIELD_DEFS) {
  const g = FIELD_GROUPS.find((x) => x.page === d.page && x.section === d.section);
  if (g) g.defs.push(d);
  else FIELD_GROUPS.push({ page: d.page, section: d.section, defs: [d] });
}

export const emptyFields = (): Fields => {
  const f: Fields = {};
  for (const d of FIELD_DEFS) f[d.key] = '';
  return f;
};

// ---------- checking ----------
export function fieldStatus(def: FieldDef, value: string | undefined): FieldStatus {
  const v = (value ?? '').trim();
  if (!v) return def.required ? 'check' : 'optional';
  if (def.options) return def.options.includes(v) ? 'ok' : 'check';
  return def.validate ? (def.validate(v) ? 'ok' : 'check') : 'ok';
}

// How many required fields are valid.
export const progress = (f: Fields) => ({
  valid: REQUIRED_DEFS.filter((d) => fieldStatus(d, f[d.key]) === 'ok').length,
  total: REQUIRED_DEFS.length,
});

// Fields that are required-but-empty, or filled-but-invalid.
export const problems = (f: Fields) =>
  FIELD_DEFS.filter((d) => fieldStatus(d, f[d.key]) === 'check').length;

// Ready = nothing to fix AND OCR confidence is high enough.
export const isReady = (d: Draft) => problems(d.fields) === 0 && d.confidence >= CONF_THRESHOLD;