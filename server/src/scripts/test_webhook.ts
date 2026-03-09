import axios from 'axios';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });

async function simulateWebhook() {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder';
    const payload = JSON.stringify({
        id: 'evt_test_webhook',
        object: 'event',
        type: 'customer.subscription.created',
        data: {
            object: {
                id: 'sub_test_123',
                object: 'subscription',
                customer: 'cus_test_123',
                status: 'active',
                items: {
                    data: [
                        { price: { id: 'price_test_123' } }
                    ]
                },
                current_period_end: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
                cancel_at_period_end: false
            }
        }
    });

    // Create signature precisely how stripe does
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signedPayload = `${timestamp}.${payload}`;
    const signature = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
    const header = `t=${timestamp},v1=${signature}`;

    try {
        const response = await axios.post('http://localhost:3001/api/billing/webhook', payload, {
            headers: {
                'stripe-signature': header,
                'Content-Type': 'application/json'
            }
        });
        console.log('Webhook delivered successfully', response.data);
    } catch (error: any) {
        console.error('Failed to deliver webhook');
        // Let's add more descriptive error handling to the console
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
        } else {
            console.error(error.message);
        }
    }
}

simulateWebhook();
