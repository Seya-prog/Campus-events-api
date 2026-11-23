import { SetMetadata } from '@nestjs/common';
import type { OrderAction } from '../policies/order.policy.js';

export const POLICY_KEY = 'policy_action';
export const CheckPolicy = (action: OrderAction) =>
  SetMetadata(POLICY_KEY, action);
