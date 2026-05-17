// Islamabad sector grid for distance estimation
const SECTOR_GRID = {
  'F-6': { x: 1, y: 5 }, 'F-7': { x: 2, y: 5 }, 'F-8': { x: 3, y: 5 }, 'F-10': { x: 4, y: 5 }, 'F-11': { x: 5, y: 5 },
  'G-6': { x: 1, y: 4 }, 'G-7': { x: 2, y: 4 }, 'G-8': { x: 3, y: 4 }, 'G-9': { x: 4, y: 4 }, 'G-10': { x: 5, y: 4 },
  'G-11': { x: 6, y: 4 }, 'G-13': { x: 7, y: 4 }, 'G-14': { x: 8, y: 4 }, 'G-15': { x: 9, y: 4 },
  'H-8':  { x: 3, y: 3 }, 'H-9':  { x: 4, y: 3 }, 'H-11': { x: 6, y: 3 }, 'H-13': { x: 7, y: 3 },
  'I-8':  { x: 3, y: 2 }, 'I-9':  { x: 4, y: 2 }, 'I-10': { x: 5, y: 2 }, 'I-11': { x: 6, y: 2 },
  'DHA':  { x: 10, y: 6 }, 'Gulshan': { x: 0, y: 6 }, 'Clifton': { x: -1, y: 7 }, 'Bahria': { x: 11, y: 5 },
};

function estimateDistance(loc1, loc2) {
  const norm = (s) => s?.trim().toUpperCase().replace(/\s+/g, '-') || '';
  const a = SECTOR_GRID[norm(loc1)] || SECTOR_GRID[Object.keys(SECTOR_GRID).find(k => k.includes(norm(loc1).slice(0,3))) || ''] || { x: 5, y: 4 };
  const b = SECTOR_GRID[norm(loc2)] || SECTOR_GRID[Object.keys(SECTOR_GRID).find(k => k.includes(norm(loc2).slice(0,3))) || ''] || { x: 5, y: 4 };
  const rawKm = Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)) * 1.8;
  return Math.round(rawKm * 10) / 10; // 1 grid unit ≈ 1.8 km
}

export function rankProviders(providers, intent, logTrace) {
  logTrace('Agent:Matching', {
    agent: 'Provider Matching Agent',
    action: 'Filtering providers by service type',
    serviceType: intent.serviceType,
    totalProviders: providers.length,
  });

  const skillMap = {
    'AC Repair': ['AC Repair', 'HVAC', 'Air Conditioning'],
    'Plumber': ['Plumber', 'Plumbing'],
    'Electrician': ['Electrician', 'Electrical'],
    'Tutor': ['Tutor', 'Teacher', 'Education'],
    'Carpenter': ['Carpenter', 'Woodwork'],
    'Painter': ['Painter', 'Painting'],
    'Cleaner': ['Cleaner', 'Cleaning', 'Maid'],
    'Beautician': ['Beautician', 'Beauty', 'Salon'],
    'Driver': ['Driver', 'Chauffeur'],
    'Cook': ['Cook', 'Chef', 'Cooking'],
  };

  const validSkills = skillMap[intent.serviceType] || [intent.serviceType];

  const available = providers.filter(p =>
    p.available &&
    p.skills.some(s => validSkills.some(vs => s.toLowerCase().includes(vs.toLowerCase())))
  );

  logTrace('Agent:Matching', {
    agent: 'Provider Matching Agent',
    action: 'Running 6-factor weighted scoring algorithm',
    candidateCount: available.length,
    factors: ['distance', 'rating', 'reliability', 'cancellationRisk', 'specialization', 'budgetFit'],
  });

  const scored = available.map(provider => {
    const distance = estimateDistance(intent.location, provider.baseLocation);
    const travelTimeMinutes = Math.round(distance * 4);

    let score = 100;
    // Factor 1: Distance (−2 pts/km, max −30)
    score -= Math.min(distance * 2, 30);
    // Factor 2: Rating bonus (+10 per 0.1 above 4.0)
    score += (provider.rating - 4.0) * 10;
    // Factor 3: Reliability score (0–1 → 0–10 pts)
    score += provider.reliabilityScore * 10;
    // Factor 4: Cancellation rate penalty (−50 × rate)
    score -= provider.cancellationRate * 50;
    // Factor 5: Specialization match (+15 if exact)
    if (provider.specialization === intent.serviceType) score += 15;
    // Factor 6: Budget fit
    if (intent.priceSensitivity === 'high' && provider.hourlyRate < 1000) score += 20;
    if (intent.priceSensitivity === 'low' && provider.rating >= 4.7) score += 10;
    // Urgency boost for closest available
    if (intent.urgency === 'high' && distance < 5) score += 10;

    return {
      ...provider,
      distance,
      travelTimeMinutes,
      matchScore: Math.round(score),
      scoreBreakdown: {
        distancePenalty: -Math.min(distance * 2, 30),
        ratingBonus: (provider.rating - 4.0) * 10,
        reliabilityBonus: provider.reliabilityScore * 10,
        cancellationPenalty: -(provider.cancellationRate * 50),
      },
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  logTrace('Agent:Matching', {
    agent: 'Provider Matching Agent',
    action: 'Ranking complete',
    topProvider: scored[0]?.name,
    topScore: scored[0]?.matchScore,
    reasoning: `Selected ${scored[0]?.name} — highest composite score factoring distance (${scored[0]?.distance}km), rating (${scored[0]?.rating}★), reliability (${Math.round((scored[0]?.reliabilityScore || 0) * 100)}%), and budget fit.`,
  });

  return scored;
}

export function generateQuote(provider, intent) {
  const baseFee = provider.hourlyRate;
  const distanceFee = Math.round(provider.distance * 25);
  const urgencySurge = intent.urgency === 'high' ? 350 : intent.urgency === 'medium' ? 0 : 0;
  const nightSurcharge = intent.preferredTime?.toLowerCase().includes('night') ? 200 : 0;
  const totalPrice = baseFee + distanceFee + urgencySurge + nightSurcharge;

  return {
    baseFee,
    distanceFee,
    urgencySurge,
    nightSurcharge,
    totalPrice,
    currency: 'PKR',
    estimatedArrival: `${provider.travelTimeMinutes} minutes`,
  };
}
