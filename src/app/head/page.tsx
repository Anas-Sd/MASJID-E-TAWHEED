import HeadEditor from "@/components/HeadEditor";
import { isHeadAuthenticated, isPasscodeConfigured } from "@/lib/auth";
import { isPushConfigured } from "@/lib/push";
import {
  getSubscriptionCount,
  getTimings,
  isPersistentStoreConfigured,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HeadPage() {
  const authenticated = await isHeadAuthenticated();
  const [initialTimings, subscriberCount] = await Promise.all([
    getTimings(),
    authenticated ? getSubscriptionCount() : Promise.resolve(0),
  ]);

  return (
    <HeadEditor
      initialTimings={initialTimings}
      initialStatus={{
        authenticated,
        passcodeConfigured: isPasscodeConfigured(),
        persistentStoreConfigured: isPersistentStoreConfigured(),
        pushConfigured: isPushConfigured(),
        subscriberCount,
      }}
    />
  );
}
