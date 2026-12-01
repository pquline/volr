export interface Disruption {
  id: string;
  station: string;
  line: string;
  last_edit: Date;
  comment: string | null;
  votes: number;
  /** bus | metro | rer | tramway (undefined for custom lines) */
  lineType?: string;
  /** This browser's own vote, from the anonymous voter cookie */
  myVote: 'up' | 'down' | null;
}

export async function fetchDisruptions(city: string): Promise<Disruption[]> {
  try {
    // Capitalize the city name to match database format
    const capitalizedCity = city.charAt(0).toUpperCase() + city.slice(1);
    const response = await fetch(`/api/disruptions?city=${encodeURIComponent(capitalizedCity)}`);
    if (!response.ok) {
      throw new Error('Failed to fetch disruptions');
    }

    const data = await response.json();

    // Transform the API response to match the expected Disruption interface
    return data.map((entry: any) => ({
      id: entry.id.toString(),
      station: entry.station,
      line: entry.lineName,
      last_edit: entry.updatedAt,
      comment: entry.comment,
      votes: entry.votes,
      lineType: entry.line?.isCustom ? undefined : entry.line?.type,
      myVote: entry.myVote ?? null
    }));
  } catch (error) {
    console.error('Error fetching disruptions:', error);
    throw error;
  }
}
