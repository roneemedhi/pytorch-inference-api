# Third-party notices

The repository’s MIT license applies to original project code. It does not replace the licenses or terms of third-party packages, pretrained model weights, or media; review those terms before redistributing them.

## Python runtime dependencies

The direct Python dependencies in the checked-in lockfile report these upstream licenses:

| Package | License reported by installed package metadata |
| --- | --- |
| FastAPI | MIT |
| HTTPX | BSD-3-Clause |
| Pillow | MIT-CMU |
| psutil | BSD-3-Clause |
| pytest | MIT |
| redis-py | MIT |
| PyTorch | Apache-2.0 and bundled third-party licenses |
| torchvision | BSD |
| Uvicorn | BSD-3-Clause |

These are the direct Python dependencies only. The ResNet-18 weights are downloaded from the upstream model host at runtime and are not included in this repository; their upstream terms apply. Transitive Python and JavaScript dependencies also retain their own licenses and notices; the lockfiles identify the resolved versions.

The JavaScript workspace includes packages under licenses such as MIT, ISC, BSD, Apache-2.0, MPL-2.0, and CC-BY-4.0. Their individual terms and attribution requirements continue to apply. The Replit Vite development plugins `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner`, and `@replit/vite-plugin-runtime-error-modal` have no license metadata in the installed package manifests. They are not dependencies of the Python API runtime; verify their redistribution terms with the upstream publisher before relying on the frontend workspace outside Replit.

## Bundled film soundtrack

`artifacts/inference-lab-film/public/audio/bg_music.mp3` has no source or license metadata in this repository. It is excluded from the project’s MIT grant. Confirm its provenance and redistribution rights before reusing or redistributing that audio file.
