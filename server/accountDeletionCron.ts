import {
  listAccountsDueForDeletion,
  listAccountStripeSubscriptionsForCancellation,
  purgeAccountData,
} from "./db";
import { cancelStripeSubscriptions } from "./stripeBilling";

type AccountDeletionDependencies = {
  listDue: typeof listAccountsDueForDeletion;
  listSubscriptions: typeof listAccountStripeSubscriptionsForCancellation;
  cancelSubscriptions: typeof cancelStripeSubscriptions;
  purge: typeof purgeAccountData;
};

const defaultDependencies: AccountDeletionDependencies = {
  listDue: listAccountsDueForDeletion,
  listSubscriptions: listAccountStripeSubscriptionsForCancellation,
  cancelSubscriptions: cancelStripeSubscriptions,
  purge: purgeAccountData,
};

export async function runAccountDeletionCron(
  now = new Date(),
  dependencies: AccountDeletionDependencies = defaultDependencies,
) {
  const dueAccounts = await dependencies.listDue(now, 20);
  const result = {
    inspected: dueAccounts.length,
    purged: 0,
    canceledSubscriptions: 0,
    missingSubscriptions: 0,
    failed: 0,
  };

  for (const account of dueAccounts) {
    try {
      const subscriptions = await dependencies.listSubscriptions(account.id);
      const cancellation = await dependencies.cancelSubscriptions(subscriptions.map(item => item.providerSubscriptionId));
      result.canceledSubscriptions += cancellation.canceled;
      result.missingSubscriptions += cancellation.missing;
      const purge = await dependencies.purge(account.id, now);
      if (purge.purged) result.purged += 1;
    } catch (error) {
      result.failed += 1;
      console.error("[account-deletion] Não foi possível concluir a exclusão agendada", { accountId: account.id, accountSlug: account.slug, error });
    }
  }

  return result;
}
