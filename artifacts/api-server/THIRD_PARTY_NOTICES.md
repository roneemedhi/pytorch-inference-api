# Third-party notices

The MIT license in this directory applies to original API project code. It does not replace the licenses or terms of third-party packages or pretrained model weights.

The direct Python dependencies report these upstream licenses:

| Package | License reported by package metadata |
| --- | --- |
| FastAPI | MIT |
| Pillow | MIT-CMU |
| psutil | BSD-3-Clause |
| redis-py | MIT |
| PyTorch | Apache-2.0 and bundled third-party licenses |
| torchvision | BSD |
| Uvicorn | BSD-3-Clause |
| HTTPX (development/test) | BSD-3-Clause |
| pytest (development/test) | MIT |

Transitive dependency licenses and notices continue to apply; see `uv.lock` for resolved versions. The ResNet-18 weights are downloaded from the upstream model host when the service starts and are not bundled in this source. Review the upstream model and dataset terms before redistributing the weights or using them in a product.
