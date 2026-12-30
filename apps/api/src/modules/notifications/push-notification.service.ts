type OneSignalResponse = { id?: string; errors?: unknown };

export async function sendUserPushNotification(
  userId: string,
  title: string,
  message: string,
): Promise<boolean> {
  const appId = process.env.ONESIGNAL_APP_ID;
  const restApiKey = process.env.ONESIGNAL_REST_API_KEY;
  if (!appId || !restApiKey) {
    console.info("Push notification skipped: OneSignal is not configured");
    return false;
  }

  const response = await fetch("https://api.onesignal.com/notifications?c=push", {
    method: "POST",
    headers: {
      Authorization: `Key ${restApiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      app_id: appId,
      target_channel: "push",
      include_aliases: { external_id: [userId] },
      headings: { en: title },
      contents: { en: message },
    }),
  });

  if (!response.ok) {
    const details = (await response.json().catch(() => null)) as OneSignalResponse | null;
    throw new Error(
      `OneSignal push failed (${response.status}): ${JSON.stringify(details?.errors ?? "provider error")}`,
    );
  }
  return true;
}
