import { cosineSimilarity } from './faceRecognitionService';
import type { User } from './firebaseService';

/**
 * Enhanced face matching service
 * Tries multiple strategies to find the best match
 */
export interface MatchResult {
  userId?: string;
  similarity: number;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Find matching user with enhanced accuracy
 */
export const findBestMatch = (
  detectedEmbedding: number[],
  users: User[],
  minSimilarity: number = -0.1
): MatchResult | null => {
  if (users.length === 0 || !detectedEmbedding || detectedEmbedding.length === 0) {
    return null;
  }

  const allMatches: Array<{ userId?: string; similarity: number; user: User }> = [];

  // Compare with all stored embeddings
  for (const user of users) {
    try {
      if (!user.embedding || user.embedding.length === 0) {
        continue;
      }

      const similarity = cosineSimilarity(detectedEmbedding, user.embedding);
      allMatches.push({
        userId: user.id,
        similarity,
        user,
      });
    } catch (error) {
      console.error('Error comparing with user:', error);
      continue;
    }
  }

  if (allMatches.length === 0) {
    return null;
  }

  // Sort by similarity (highest first)
  allMatches.sort((a, b) => b.similarity - a.similarity);

  const bestMatch = allMatches[0];
  const secondBest = allMatches.length > 1 ? allMatches[1] : null;

  // Calculate confidence based on similarity and gap
  const similarityGap = secondBest 
    ? bestMatch.similarity - secondBest.similarity 
    : Infinity;

  let confidence: 'high' | 'medium' | 'low' = 'low';

  // High confidence: similarity >= 0.1 and gap > 0.2
  if (bestMatch.similarity >= 0.1 && similarityGap > 0.2) {
    confidence = 'high';
  }
  // Medium confidence: similarity >= -0.05 or (gap > 0.15 and similarity > -0.2)
  else if (bestMatch.similarity >= -0.05 || (similarityGap > 0.15 && bestMatch.similarity > -0.2)) {
    confidence = 'medium';
  }
  // Low confidence: similarity >= minSimilarity but not meeting above criteria
  else if (bestMatch.similarity >= minSimilarity) {
    confidence = 'low';
  }

  console.log(`📊 Match Analysis:`);
  console.log(`   Best: ${bestMatch.userId} (${bestMatch.similarity.toFixed(3)})`);
  if (secondBest) {
    console.log(`   Second: ${secondBest.userId} (${secondBest.similarity.toFixed(3)})`);
    console.log(`   Gap: ${similarityGap.toFixed(3)}`);
  } else {
    console.log(`   Only one user in database`);
  }
  console.log(`   Confidence: ${confidence}`);

  // CRITICAL: When there's only one user, use intelligent matching for mock embeddings
  // With mock embeddings, similarity will be lower than real face recognition
  // So we need to balance between accepting registered faces and rejecting unregistered ones
  if (users.length === 1) {
    // For mock embeddings: accept if similarity is positive and confidence is reasonable
    // Negative similarity = definitely not a match
    // Low positive similarity (< 0.05) with low confidence = likely not a match
    // Higher positive similarity (> 0.05) or medium+ confidence = likely a match
    
    if (bestMatch.similarity < 0) {
      // Negative similarity = definitely reject
      console.log(`❌ Match rejected: Negative similarity (${bestMatch.similarity.toFixed(3)}) indicates this is NOT the registered user`);
      return null;
    }
    
    if (bestMatch.similarity < 0.05 && confidence === 'low') {
      // Very low positive similarity with low confidence = likely not a match
      console.log(`❌ Match rejected: Similarity too low (${bestMatch.similarity.toFixed(3)}) with low confidence`);
      return null;
    }
    
    // Accept if:
    // 1. Similarity >= 0.05 (reasonable positive similarity), OR
    // 2. Similarity >= 0.0 and confidence is at least medium
    if (bestMatch.similarity >= 0.05 || (bestMatch.similarity >= 0.0 && confidence !== 'low')) {
      console.log(`✅ Single user match accepted: similarity ${bestMatch.similarity.toFixed(3)}, confidence: ${confidence}`);
      // Continue to return the match below
    } else {
      console.log(`❌ Match rejected: Similarity ${bestMatch.similarity.toFixed(3)} is too low for reliable match`);
      return null;
    }
  }

  // For multiple users, use the standard threshold but still require reasonable confidence
  if (users.length > 1) {
    // Require at least medium confidence or high similarity
    if (confidence === 'low' && bestMatch.similarity < 0.05) {
      console.log(`❌ Match rejected: Low confidence and similarity too low (${bestMatch.similarity.toFixed(3)})`);
      return null;
    }
  }

  // Only return match if similarity meets minimum threshold
  if (bestMatch.similarity >= minSimilarity) {
    return {
      userId: bestMatch.userId,
      similarity: bestMatch.similarity,
      confidence,
    };
  }

  return null;
};

