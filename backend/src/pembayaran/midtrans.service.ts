import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as MidtransClient from 'midtrans-client';
import * as crypto from 'crypto';

@Injectable()
export class MidtransService {
  private snap: MidtransClient.Snap;
  private core: MidtransClient.CoreApi;

  constructor(private config: ConfigService) {
    const serverKey = this.config.get<string>('MIDTRANS_SERVER_KEY')!;
    const clientKey = this.config.get<string>('MIDTRANS_CLIENT_KEY')!;
    const isProduction = this.config.get('MIDTRANS_IS_PRODUCTION') === 'true';

    this.snap = new MidtransClient.Snap({ isProduction, serverKey, clientKey });
    this.core = new MidtransClient.CoreApi({
      isProduction,
      serverKey,
      clientKey,
    });
  }

  async createQrisTransaction(params: {
    orderId: string;
    amount: number;
    customerName: string;
    itemName: string;
  }) {
    const response = await this.core.charge({
      payment_type: 'qris',
      transaction_details: {
        order_id: params.orderId,
        gross_amount: params.amount,
      },
      qris: { acquirer: 'gopay' },
      item_details: [
        {
          id: params.orderId,
          price: params.amount,
          quantity: 1,
          name: params.itemName,
        },
      ],
      customer_details: { first_name: params.customerName },
    });

    const qrAction = (response.actions as any[])?.find(
      (a: any) => a.name === 'generate-qr-code',
    );

    return {
      order_id: response.order_id as string,
      qr_string: (qrAction?.url ?? response.qr_string) as string,
      expired_time: response.expiry_time as string,
      transaction_id: response.transaction_id as string,
    };
  }

  async checkTransactionStatus(orderId: string): Promise<any> {
    return (this.core as any).transaction.status(orderId);
  }

  verifySignature(
    orderId: string,
    statusCode: string,
    grossAmount: string,
    signatureKey: string,
  ): boolean {
    const serverKey = this.config.get<string>('MIDTRANS_SERVER_KEY')!;
    const hash = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex');
    return hash === signatureKey;
  }
}
