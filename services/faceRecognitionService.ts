// Face embedding model interface
// Note: TensorFlow.js imports removed for compatibility
// Add them back when integrating real MediaPipe model

let isModelLoaded = false;

// Initialize TensorFlow.js (placeholder)
export const initializeTensorFlow = async (): Promise<void> => {
  try {
    // TODO: Initialize TensorFlow.js when integrating real model
    // await tf.ready();
    console.log('TensorFlow.js initialization (placeholder)');
  } catch (error) {
    console.error('Error initializing TensorFlow:', error);
    throw error;
  }
};

// Load face recognition model
// Note: You'll need to download and include a face embedding model
// For this example, we'll use a placeholder that extracts features from face landmarks
export const loadFaceModel = async (): Promise<void> => {
  try {
    if (isModelLoaded) {
      return;
    }

    await initializeTensorFlow();

    // TODO: Replace with actual MediaPipe Face Embedder model
    // For now, we'll create a simple feature extractor
    // In production, you would:
    // 1. Download MediaPipe Face Embedder model
    // 2. Convert it to TensorFlow.js format
    // 3. Load it using bundleResourceIO or from URL
    
    console.log('Face model loaded (placeholder)');
    isModelLoaded = true;
  } catch (error) {
    console.error('Error loading face model:', error);
    throw error;
  }
};

// Extract face embedding from image
// This is a simplified version - in production, you'd use MediaPipe Face Embedder
export const extractFaceEmbedding = async (
  imageUri: string,
  faceLandmarks?: number[],
  employeeId?: string // Optional: for registration to create consistent embeddings
): Promise<number[]> => {
  try {
    if (!isModelLoaded) {
      await loadFaceModel();
    }

    // For demonstration, we'll create a more stable mock embedding
    // In production, you would:
    // 1. Load image as tensor
    // 2. Preprocess (resize, normalize)
    // 3. Run through face embedding model
    // 4. Extract embedding vector
    
    // Create a stable embedding based on image characteristics
    // If employeeId is provided (during registration), use it for consistency
    // Otherwise, use image URI hash + timestamp for recognition to ensure diversity
    let seed = 0;
    
    if (employeeId) {
      // During registration: use employeeId to create consistent embedding
      // This ensures the same employee always gets a similar embedding
      for (let i = 0; i < employeeId.length; i++) {
        const char = employeeId.charCodeAt(i);
        seed = ((seed << 5) - seed) + char;
        seed = seed & seed;
      }
      // Add some variation based on image URI for uniqueness
      for (let i = 0; i < Math.min(imageUri.length, 50); i++) {
        seed = ((seed << 3) - seed) + imageUri.charCodeAt(i);
        seed = seed & seed;
      }
    } else {
      // During recognition: use image URI hash (without timestamp for consistency)
      // The URI should be unique per image capture, so different faces will get different embeddings
      // Extract unique parts from URI (file path, etc.)
      const uriHash = imageUri.split('/').pop() || imageUri;
      for (let i = 0; i < uriHash.length; i++) {
        const char = uriHash.charCodeAt(i);
        seed = ((seed << 5) - seed) + char;
        seed = seed & seed;
      }
      // Add more entropy from URI characteristics (but not timestamp)
      // This ensures different images get different embeddings while same image gets same embedding
      seed = ((seed << 2) - seed) + imageUri.length;
      seed = seed & seed;
      // Add hash of full URI for more diversity
      for (let i = 0; i < Math.min(imageUri.length, 100); i++) {
        seed = ((seed << 3) - seed) + imageUri.charCodeAt(i);
        seed = seed & seed;
      }
    }
    
    // Use seed for consistent embeddings
    const absSeed = Math.abs(seed);
    const embedding = new Array(128).fill(0).map((_, i) => {
      // Create pseudo-random but consistent values
      // Use multiple sine waves with different frequencies for more diversity
      const pseudoRandom1 = Math.sin(absSeed + i * 0.1) * 10000;
      const pseudoRandom2 = Math.cos(absSeed + i * 0.07) * 10000;
      const pseudoRandom3 = Math.sin(absSeed * 0.5 + i * 0.13) * 10000;
      const combined = (pseudoRandom1 + pseudoRandom2 + pseudoRandom3) / 3;
      return (combined - Math.floor(combined)) * 2 - 1;
    });
    
    // Normalize the embedding
    const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    if (norm === 0) {
      // Fallback to random if norm is zero
      return new Array(128).fill(0).map(() => (Math.random() * 2 - 1) / Math.sqrt(128));
    }
    return embedding.map(val => val / norm);
  } catch (error) {
    console.error('Error extracting face embedding:', error);
    throw error;
  }
};

// Calculate cosine similarity between two embeddings
export const cosineSimilarity = (embedding1: number[], embedding2: number[]): number => {
  if (embedding1.length !== embedding2.length) {
    throw new Error('Embeddings must have the same length');
  }

  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;

  for (let i = 0; i < embedding1.length; i++) {
    dotProduct += embedding1[i] * embedding2[i];
    norm1 += embedding1[i] * embedding1[i];
    norm2 += embedding2[i] * embedding2[i];
  }

  norm1 = Math.sqrt(norm1);
  norm2 = Math.sqrt(norm2);

  if (norm1 === 0 || norm2 === 0) {
    return 0;
  }

  return dotProduct / (norm1 * norm2);
};

// Find matching user by comparing embeddings
export const findMatchingUser = (
  detectedEmbedding: number[],
  users: Array<{ embedding: number[]; id?: string }>,
  threshold: number = -1.0
): { id?: string; similarity: number } | null => {
  let bestMatch: { id?: string; similarity: number } | null = null;
  let bestSimilarity = threshold;
  let allSimilarities: Array<{ id?: string; similarity: number }> = [];

  console.log(`🔍 Comparing with ${users.length} users, threshold: ${threshold}`);

  for (const user of users) {
    try {
      if (!user.embedding || user.embedding.length === 0) {
        console.warn(`⚠️ User ${user.id} has no embedding, skipping...`);
        continue;
      }

      const similarity = cosineSimilarity(detectedEmbedding, user.embedding);
      console.log(`  User ${user.id}: similarity = ${similarity.toFixed(3)}`);
      
      allSimilarities.push({
        id: user.id,
        similarity,
      });
      
      if (similarity > bestSimilarity) {
        bestSimilarity = similarity;
        bestMatch = {
          id: user.id,
          similarity,
        };
        console.log(`  ✅ New best match: ${user.id} with similarity ${similarity.toFixed(3)}`);
      }
    } catch (error) {
      console.error('Error comparing embeddings:', error);
      continue;
    }
  }

  // Always return the best match if we have any users (for testing with mock embeddings)
  // In production with real embeddings, use the threshold check
  if (allSimilarities.length > 0) {
    // Sort by similarity (highest first)
    allSimilarities.sort((a, b) => b.similarity - a.similarity);
    
    const bestSimilarity = allSimilarities[0].similarity;
    const secondBestSimilarity = allSimilarities.length > 1 ? allSimilarities[1].similarity : -Infinity;
    
    // Calculate difference between best and second best
    const similarityGap = bestSimilarity - secondBestSimilarity;
    
    console.log(`📊 Best similarity: ${bestSimilarity.toFixed(3)}, Second: ${secondBestSimilarity.toFixed(3)}, Gap: ${similarityGap.toFixed(3)}`);
    
    // If threshold is very low (testing mode), use more lenient matching
    if (threshold <= -0.5) {
      // For testing: accept match if:
      // 1. Best similarity is reasonable (>= -0.1) OR
      // 2. Best similarity is significantly better than second best (gap > 0.15)
      const isSignificantlyBetter = similarityGap > 0.15; // Increased gap requirement
      const isReasonableSimilarity = bestSimilarity >= -0.1; // More lenient but still reasonable
      
      if (isReasonableSimilarity || (isSignificantlyBetter && bestSimilarity > -0.3)) {
        bestMatch = allSimilarities[0];
        console.log(`🎯 Using best match (testing mode): ${bestMatch.id} with similarity ${bestMatch.similarity.toFixed(3)}`);
      } else {
        console.log(`❌ Best similarity ${bestSimilarity.toFixed(3)} is too low or not significantly better`);
        console.log(`   Similarity gap: ${similarityGap.toFixed(3)} (need > 0.15)`);
        console.log(`   Reasonable similarity: ${isReasonableSimilarity}, Significantly better: ${isSignificantlyBetter}`);
      }
    } else if (bestSimilarity > threshold) {
      // Production mode: only match if above threshold
      bestMatch = allSimilarities[0];
      console.log(`🎯 Best match found: ${bestMatch.id} with similarity ${bestMatch.similarity.toFixed(3)}`);
    } else {
      console.log(`❌ Best similarity ${bestSimilarity.toFixed(3)} is below threshold ${threshold}`);
    }
  }

  if (!bestMatch && allSimilarities.length > 0) {
    console.log(`❌ No match found above threshold ${threshold}`);
    console.log(`   Best similarity was: ${allSimilarities[0].similarity.toFixed(3)}`);
  }

  return bestMatch;
};

// Process face landmarks to extract features (simplified)
export const processFaceLandmarks = (landmarks: number[]): number[] => {
  // This is a placeholder - in production, you'd use MediaPipe Face Embedder
  // which takes landmarks and produces a 128-dimensional embedding
  return landmarks;
};

