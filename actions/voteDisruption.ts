export type Vote = 'up' | 'down';

/**
 * Called from the browser (not a server action) so the API sees the user's own
 * IP and anonymous voter cookie.
 * @param vote the vote the user wants to have on this report; null removes it
 */
export async function voteDisruption(id: string, vote: Vote | null) {
  try {
    const response = await fetch(`/api/disruptions/${id}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vote }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return { success: false as const, status: response.status, error: data?.error as string | undefined };
    }
    return { success: true as const, votes: data.votes as number, myVote: data.myVote as Vote | null };
  } catch {
    return { success: false as const, status: 0, error: undefined };
  }
}
