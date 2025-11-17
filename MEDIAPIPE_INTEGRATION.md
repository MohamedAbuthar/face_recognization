# MediaPipe Face Recognition Integration Guide

## Current Implementation Status

The app currently uses **placeholder/mock embeddings** for face recognition. This allows the app structure and Firebase integration to work, but you need to integrate a real MediaPipe model for production use.

## Integration Options

### Option 1: MediaPipe Face Embedder (Recommended)

MediaPipe Face Embedder is the official solution for face recognition in React Native.

#### Steps:

1. **Download the Model**
   - Visit [MediaPipe Solutions](https://developers.google.com/mediapipe/solutions/vision/face_embedder)
   - Download the Face Embedder model files

2. **Convert to TensorFlow.js Format**
   ```bash
   # Use tensorflowjs_converter
   tensorflowjs_converter \
     --input_format=tf_saved_model \
     --output_format=tfjs_graph_model \
     /path/to/mediapipe/model \
     /path/to/output/model
   ```

3. **Add Model to Project**
   - Create `assets/models/face_embedder/` directory
   - Place model files (`model.json`, `*.bin`) in this directory

4. **Update `services/faceRecognitionService.ts`**

   Replace the `extractFaceEmbedding` function:

   ```typescript
   import * as tf from '@tensorflow/tfjs';
   import { bundleResourceIO } from '@tensorflow/tfjs-react-native';
   import { Asset } from 'expo-asset';

   let faceEmbedderModel: tf.LayersModel | null = null;

   export const loadFaceModel = async (): Promise<void> => {
     try {
       if (faceEmbedderModel) return;

       await initializeTensorFlow();

       // Load model from assets
       const modelJson = require('@/assets/models/face_embedder/model.json');
       faceEmbedderModel = await tf.loadLayersModel(
         bundleResourceIO(modelJson)
       );

       isModelLoaded = true;
       console.log('Face Embedder model loaded');
     } catch (error) {
       console.error('Error loading face model:', error);
       throw error;
     }
   };

   export const extractFaceEmbedding = async (
     imageUri: string,
     faceLandmarks?: number[]
   ): Promise<number[]> => {
     if (!isModelLoaded || !faceEmbedderModel) {
       await loadFaceModel();
     }

     try {
       // Load and preprocess image
       const imageAsset = Asset.fromURI(imageUri);
       await imageAsset.downloadAsync();
       
       const imageTensor = tf.browser.fromPixels(
         await Image.loadAsync(imageAsset.localUri!)
       );

       // Preprocess: resize to model input size (typically 192x192)
       const resized = tf.image.resizeBilinear(imageTensor, [192, 192]);
       const normalized = resized.div(255.0);
       const batched = normalized.expandDims(0);

       // Run inference
       const prediction = faceEmbedderModel.predict(batched) as tf.Tensor;
       const embedding = await prediction.data();

       // Cleanup
       imageTensor.dispose();
       resized.dispose();
       normalized.dispose();
       batched.dispose();
       prediction.dispose();

       // Convert to array and normalize
       const embeddingArray = Array.from(embedding);
       const norm = Math.sqrt(
         embeddingArray.reduce((sum, val) => sum + val * val, 0)
       );
       return embeddingArray.map(val => val / norm);
     } catch (error) {
       console.error('Error extracting face embedding:', error);
       throw error;
     }
   };
   ```

### Option 2: MediaPipe Face Landmarker + Custom Embedding

Use MediaPipe Face Landmarker to detect face landmarks, then extract features.

#### Steps:

1. **Install MediaPipe React Native Package** (if available)
   ```bash
   npm install @mediapipe/face_mesh
   ```

2. **Update `services/cameraService.ts`**

   ```typescript
   import { FaceMesh } from '@mediapipe/face_mesh';

   const faceMesh = new FaceMesh({
     locateFile: (file) => {
       return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
     }
   });

   faceMesh.setOptions({
     maxNumFaces: 1,
     refineLandmarks: true,
     minDetectionConfidence: 0.5,
     minTrackingConfidence: 0.5
   });

   export const detectFace = async (imageUri: string): Promise<FaceDetectionResult> => {
     // Use MediaPipe Face Mesh to detect landmarks
     // Then extract embedding from landmarks
   };
   ```

3. **Extract Embedding from Landmarks**

   You can use the landmarks directly or pass them to a separate embedding model.

### Option 3: Use React Native Vision Camera with Face Detector

Use `react-native-vision-camera` with `vision-camera-face-detector` plugin.

#### Steps:

1. **Install Packages** (already in package.json)
   ```bash
   npm install react-native-vision-camera vision-camera-face-detector
   ```

2. **Update `app/(tabs)/recognize.tsx`**

   ```typescript
   import { useCameraDevice, useFrameProcessor } from 'react-native-vision-camera';
   import { useFaceDetector } from 'vision-camera-face-detector';

   const device = useCameraDevice('front');
   const { detectFaces } = useFaceDetector();

   const frameProcessor = useFrameProcessor((frame) => {
     'worklet';
     const faces = detectFaces(frame);
     if (faces.length > 0) {
       // Process face and extract embedding
     }
   }, []);
   ```

3. **Extract Embedding from Detected Face**

   Use the face detection results to crop the face region and extract embedding.

## Testing Your Integration

1. **Test Face Detection**
   - Verify faces are detected correctly
   - Check landmark/face region extraction

2. **Test Embedding Extraction**
   - Ensure embeddings are consistent for the same face
   - Verify embedding dimensions match (typically 128 or 512)

3. **Test Similarity Matching**
   - Test with known faces
   - Adjust similarity threshold based on results
   - Test with different lighting conditions

## Performance Optimization

1. **Model Quantization**
   - Use quantized models for faster inference
   - Consider INT8 quantization for mobile devices

2. **Frame Skipping**
   - Don't process every frame
   - Current implementation processes every 2 seconds

3. **Image Preprocessing**
   - Resize images before processing
   - Use appropriate quality settings

4. **Caching**
   - Cache loaded models
   - Cache user embeddings in memory

## Troubleshooting

### Model Not Loading
- Check file paths are correct
- Verify model format is compatible
- Check bundle size limits

### Poor Recognition Accuracy
- Adjust similarity threshold
- Ensure good lighting conditions
- Verify face is properly aligned
- Check embedding normalization

### Performance Issues
- Reduce image resolution
- Use quantized models
- Increase detection interval
- Optimize preprocessing pipeline

## Recommended Similarity Thresholds

- **0.5-0.6**: Lenient (may have false positives)
- **0.6-0.7**: Balanced (recommended)
- **0.7-0.8**: Strict (may miss some matches)
- **0.8+**: Very strict (high accuracy, low recall)

## Additional Resources

- [MediaPipe Face Embedder Documentation](https://developers.google.com/mediapipe/solutions/vision/face_embedder)
- [TensorFlow.js React Native Guide](https://github.com/tensorflow/tfjs/tree/master/tfjs-react-native)
- [React Native Vision Camera](https://react-native-vision-camera.com/)
- [Face Recognition Best Practices](https://github.com/ageitgey/face_recognition)

