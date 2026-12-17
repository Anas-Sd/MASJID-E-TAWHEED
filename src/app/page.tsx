import MasjidBoard from "@/components/MasjidBoard";
import { getTimings } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialTimings = await getTimings();
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";

  return (
    <MasjidBoard
      initialTimings={initialTimings}
      vapidPublicKey={vapidPublicKey}
    />
  );
}
