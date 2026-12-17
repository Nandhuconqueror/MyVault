import { documentFormSchema } from '@/src/features/documents/application/validation/documentSchema';
import { getDocumentExpiryStatus } from '@/src/features/documents/domain/rules/documentStatus';

describe('Documents domain and validation', () => {
  it('computes expiry status badges accurately', () => {
    const ref = new Date('2026-06-01T00:00:00Z');
    expect(getDocumentExpiryStatus(null, ref).status).toBe('none');
    expect(getDocumentExpiryStatus('2026-05-31', ref).status).toBe('expired');
    expect(getDocumentExpiryStatus('2026-06-15', ref).status).toBe(
      'expiring_soon'
    );
    expect(getDocumentExpiryStatus('2027-01-01', ref).status).toBe('valid');
  });

  it('validates document form fields', () => {
    const invalid = documentFormSchema.safeParse({
      documentType: 'pan',
      title: '',
      issueDate: '15-01-2020',
      expiryDate: '',
    });
    expect(invalid.success).toBe(false);

    const valid = documentFormSchema.safeParse({
      documentType: 'pan',
      title: 'Personal PAN',
      issuer: 'Income Tax Dept',
      maskedReference: 'XXXXX1234X',
      issueDate: '2020-01-15',
      expiryDate: '',
      notes: '',
    });
    expect(valid.success).toBe(true);
  });
});
