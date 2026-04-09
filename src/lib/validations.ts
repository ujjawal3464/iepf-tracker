import { z } from 'zod';

const alphanumWithSpaces = /^[a-zA-Z0-9\s]*$/;
const addressChars = /^[a-zA-Z0-9\s,.\-\/#]*$/;

export const nameField = (label: string, required = true) => {
  let field = z.string().trim().max(30, `${label} must be at most 30 characters`).regex(alphanumWithSpaces, `${label} must be alphanumeric`);
  if (required) field = field.min(1, `${label} is required`);
  return required ? field : field.optional().or(z.literal(''));
};

export const caseFormSchema = z.object({
  // Shareholder
  shareholderFirstName: z.string().trim().min(1, 'First name is required').max(30).regex(alphanumWithSpaces, 'Alphanumeric only'),
  shareholderMiddleName: z.string().trim().max(30).regex(alphanumWithSpaces, 'Alphanumeric only').optional().or(z.literal('')),
  shareholderLastName: z.string().trim().min(1, 'Last name is required').max(30).regex(alphanumWithSpaces, 'Alphanumeric only'),

  // Joint 1
  joint1FirstName: z.string().trim().max(30).regex(alphanumWithSpaces).optional().or(z.literal('')),
  joint1MiddleName: z.string().trim().max(30).regex(alphanumWithSpaces).optional().or(z.literal('')),
  joint1LastName: z.string().trim().max(30).regex(alphanumWithSpaces).optional().or(z.literal('')),

  // Joint 2
  joint2FirstName: z.string().trim().max(30).regex(alphanumWithSpaces).optional().or(z.literal('')),
  joint2MiddleName: z.string().trim().max(30).regex(alphanumWithSpaces).optional().or(z.literal('')),
  joint2LastName: z.string().trim().max(30).regex(alphanumWithSpaces).optional().or(z.literal('')),

  // Folio
  folioNo: z.string().trim().min(1, 'Folio No. is required').max(20, 'Max 20 characters').regex(/^[a-zA-Z0-9\s]*$/, 'Alphanumeric only'),
  numberOfShares: z.coerce.number().int('Must be a whole number').min(1, 'Must be at least 1').max(999999, 'Max 6 digits'),

  // Date
  dateOfReceipt: z.string().min(1, 'Date of receipt is required'),

  // Claimant
  claimantName: z.string().trim().min(1, 'Claimant name is required').max(100, 'Max 100 characters'),
  claimantEmail: z.string().trim().email('Invalid email format').optional().or(z.literal('')),
  claimantMobile: z.string().trim().regex(/^\d{0,15}$/, 'Must be numeric, max 15 digits').optional().or(z.literal('')),
  claimantAddress: z.string().trim().max(250, 'Max 250 characters').regex(addressChars, 'Invalid characters in address').optional().or(z.literal('')),

  // SRN
  srnFormIepf5: z.string().trim().max(50).optional().or(z.literal('')),

  // Request types (multi-select)
  requestTypeIds: z.array(z.string()).min(1, 'Select at least one request type'),

  // Duplicate override
  duplicateOverride: z.boolean().optional(),
  duplicateOverrideReason: z.string().optional().or(z.literal('')),
});

export type CaseFormData = z.infer<typeof caseFormSchema>;

export const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

export const statusChangeSchema = z.object({
  newStatusId: z.string().min(1, 'Status is required'),
  remarks: z.string().min(1, 'Remarks are required for status change').max(500),
});

export const remarkSchema = z.object({
  remark: z.string().min(1, 'Remark is required').max(1000),
});

export function buildSearchString(data: {
  folioNo: string;
  shareholderFirstName: string;
  shareholderMiddleName?: string | null;
  shareholderLastName: string;
  claimantName: string;
  srnFormIepf5?: string | null;
}): string {
  return [data.folioNo, data.shareholderFirstName, data.shareholderMiddleName, data.shareholderLastName, data.claimantName, data.srnFormIepf5]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export async function generateCaseNo(prisma: any): Promise<string> {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `IEPF-${ym}-`;
  
  // Find the highest existing case number with this prefix
  const lastCase = await prisma.iepfCase.findFirst({
    where: { caseNo: { startsWith: prefix } },
    orderBy: { caseNo: 'desc' },
  });
  
  let nextNum = 1;
  if (lastCase) {
    const lastNum = parseInt(lastCase.caseNo.replace(prefix, ''), 10);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }
  
  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}
