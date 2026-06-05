const KHALTI_SECRET_KEY = process.env.KHALTI_SECRET_KEY || '';
const KHALTI_API_BASE = process.env.KHALTI_API_BASE || 'https://a.khalti.com/api/v2';
const KHALTI_TEST_MODE = process.env.KHALTI_TEST_MODE !== 'false';

interface KhaltiVerificationResponse {
  status: string;
  idx: string;
  type: string;
  amount: number;
  fee_amount: number;
  refunded: boolean;
}

export async function verifyKhaltiPayment(token: string, amountInNpr: number): Promise<{ success: boolean; message: string; transactionId?: string }> {
  if (KHALTI_TEST_MODE) {
    return { success: true, message: 'Test mode payment verified', transactionId: `test_txn_${Date.now()}` };
  }

  const amountInPaisa = Math.round(amountInNpr * 100);

  try {
    const response = await fetch(`${KHALTI_API_BASE}/epayment/verify/`, {
      method: 'POST',
      headers: {
        'Authorization': `Key ${KHALTI_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token, amount: amountInPaisa }),
    });

    const data = (await response.json()) as KhaltiVerificationResponse;

    if (!response.ok || data.status !== 'completed') {
      return { success: false, message: data.status || 'Payment verification failed' };
    }

    return { success: true, message: 'Payment verified successfully', transactionId: data.idx };
  } catch (err) {
    console.error('Khalti API error:', err);
    return { success: false, message: 'Failed to communicate with Khalti' };
  }
}
