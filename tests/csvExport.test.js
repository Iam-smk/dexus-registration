import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { exportRegistrationsCsv } from '../src/utils/csvExport';

describe('CSV Export Safety', () => {
  let capturedBlob = null;

  beforeEach(() => {
    capturedBlob = null;
    globalThis.Blob = class MockBlob {
      constructor(parts, opts) {
        this.parts = parts;
        this.type = opts?.type;
        capturedBlob = parts.join('');
      }
    };
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock');
    globalThis.URL.revokeObjectURL = vi.fn();
    globalThis.document = {
      createElement: vi.fn(() => ({
        setAttribute: vi.fn(),
        click: vi.fn(),
      })),
      body: {
        appendChild: vi.fn(),
        removeChild: vi.fn(),
      },
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('escapes formula injection characters and formats multi-event arrays', () => {
    exportRegistrationsCsv([
      {
        registrationId: 'DX26-ABC123',
        participantName: '=HYPERLINK("evil")',
        email: 'student@anjac.edu.in',
        mobile: '9876543210',
        department: 'Data Science',
        year: '2nd Year UG',
        collegeName: 'ANJAC, Sivakasi',
        selectedEvents: ['python-clash', 'ai-director'],
        registrationFee: 200,
        paymentStatus: 'Pending',
        registrationStatus: 'Submitted',
        transactionId: 'TXN123456',
      },
    ]);

    expect(capturedBlob).toContain(`"'=HYPERLINK(""evil"")"`);
    expect(capturedBlob).toContain(`"python-clash | ai-director"`);
  });
});
