export interface Feature {
  name: string
  image?: string
  image_url?: string
  description: string
}

export const FEATURES: Record<string, Feature> = {
  // Static features have been moved to the database (managed via admin panel)
}

// Helper function to match feature names (retained for backward compatibility during transition)
export function getFeatureByName(featureName: string): Feature | null {
  const normalized = featureName.trim()

  // Case-insensitive match in the empty FEATURES record
  for (const [key, feature] of Object.entries(FEATURES)) {
    if (key.toLowerCase() === normalized.toLowerCase()) {
      return feature
    }
  }

  return null
}
