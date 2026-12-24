# Models

These files run in the visitor's browser. `scripts/copy-vendor.mjs` copies them to
`public/vendor/models-<version>/`. If you replace one, raise `MODELS_VERSION` and update its size in
`src/config/vendor.ts`, because browsers keep each version forever.

| File           | Model                         | Used for                           | Licence      | Source                                                                                   |
| -------------- | ----------------------------- | ---------------------------------- | ------------ | ---------------------------------------------------------------------------------------- |
| `people.onnx`  | MODNet (photographic, 16-bit) | Cutting out people                 | Apache-2.0   | [Code](https://github.com/ZHKKKe/MODNet), [ONNX](https://huggingface.co/Xenova/modnet)   |
| `objects.onnx` | U²-Net small (`u2netp`)       | Cutting out things and animals     | Apache-2.0   | [Code](https://github.com/xuebinqin/U-2-Net)                                             |
| `enlarge.onnx` | Real-ESRGAN `general-x4v3`    | Enlarging pictures                 | BSD-3-Clause | [Code](https://github.com/xinntao/Real-ESRGAN)                                           |
| `faces.onnx`   | YuNet (`2023mar`)             | Finding a face for passport photos | MIT          | [OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) |
