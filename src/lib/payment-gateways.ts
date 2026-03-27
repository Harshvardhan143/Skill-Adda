export interface PaymentGateway {
    id: string;
    name: string;
    description: string;
    logoUrl?: string; // Optional logo
    sandboxUrl: string; // The URL to redirect to for sandbox payments
}

// Global list of supported payment gateways.
// Other members can add their own gateways here by simply adding an object to the array.
export const paymentGateways: PaymentGateway[] = [
    {
        id: 'paytm',
        name: 'Paytm gateway',
        description: 'Pay using Paytm Wallet, UPI or Bank Account',
        sandboxUrl: '/sandbox/paytm'
    }
    // New gateways can be added below:
    // { id: 'stripe', name: 'Stripe', description: 'Credit Card', sandboxUrl: '/sandbox/stripe' }
];

export function getPaymentGateway(id: string): PaymentGateway | undefined {
    return paymentGateways.find(gw => gw.id === id);
}
