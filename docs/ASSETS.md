# Assets

La copia histórica de Three.js conserva su licencia MIT en legacy/THREE-LICENSE.txt. El cliente nuevo usa el paquete de npm. El escenario inicial se genera con geometría propia.

## Cámara opcional

| Recurso | Autor y licencia | Uso y distribución |
| --- | --- | --- |
| MediaPipe Tasks Vision 1.2.3, cargador y motor WebAssembly | Google MediaPipe, Apache-2.0 según los metadatos de la versión npm | Inferencia local de gestos en el navegador. Vite entrega el paquete y el motor desde el mismo origen cuando se activa la cámara. [Paquete publicado](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/1.2.3) |
| MediaPipe Face Landmarker FP16 v1 | Google MediaPipe, Apache-2.0 según la ficha enlazada desde Google AI Edge | Copia local en apps/client/public/models/face_landmarker.task, 3.758.596 bytes. SHA-256 verificado: 64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff. [Origen oficial](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) · [Ficha y licencia](https://huggingface.co/litert-community/MediaPipe-FaceLandmarker) · [API oficial](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker?tab=Web) |
