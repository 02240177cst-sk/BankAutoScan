// export type FieldKey = string;
// export type Fields = Record<string, string>;
// export type Status = 'pending' | 'registered';

// // photos[0] = page 1 (Customer Information), photos[1] = page 2 (Spouse & income).
// // A photo is a file URI, 'demo' for the built-in samples, or null if not captured yet.
// export type Draft = {
//   formId: string;
//   confidence: number;
//   fields: Fields;
//   photos: (string | null)[];
// };

// export type FormRecord = Draft & {
//   id: number;
//   status: Status;
//   createdAt: number;
//   registeredAt: number | null;
// };

// export type Settings = { sample: boolean; endpoint: string; key: string };

// export type RootStackParamList = {
//   Tabs: undefined;
//   Review: { draft: Draft; source: 'scan' | 'pending' | 'registered' };
// };

export type FieldKey = string;
export type PageNo = 1 | 2 | 3 | 4 | 5;
export type Fields = Record<string, string>;
export type Status = 'pending' | 'registered';

// photos[0] = page 1 (Saving account opening), photos[1] = page 2 (Customer information),
// photos[2] = page 3 (Spouse details & income), photos[3] = page 4 (customername, date, & signature).
// photos[4] = page 5 (customer name, date & signature).
// A photo is a file URI, 'demo' for the built-in samples, or null if not captured yet.
export type Draft = {
  formId: string;
  confidence: number;
  fields: Fields;
  photos: (string | null)[];
};

export type FormRecord = Draft & {
  id: number;
  status: Status;
  createdAt: number;
  registeredAt: number | null;
};

export type Settings = { sample: boolean; endpoint: string; key: string };

export type RootStackParamList = {
  Tabs: undefined;
  Review: { draft: Draft; source: 'scan' | 'pending' | 'registered' };
};