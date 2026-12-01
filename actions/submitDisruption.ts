import { z } from 'zod';

const formSchema = z.object({
  city: z.string().min(1),
  line: z.string().min(1),
  station: z.string().min(1),
  comment: z.string().max(40).optional(),
});

/**
 * Called from the browser (not a server action) so rate limiting applies to
 * the user's own IP rather than to the server's.
 */
export async function submitDisruption(data: z.infer<typeof formSchema>) {
  try {
    const response = await fetch('/api/disruptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: data.city.charAt(0).toUpperCase() + data.city.slice(1),
        lineName: data.line,
        station: data.station,
        comment: data.comment,
      }),
    });

    if (!response.ok) {
      return { success: false as const, status: response.status };
    }
    return { success: true as const, data: await response.json() };
  } catch {
    return { success: false as const, status: 0 };
  }
}
