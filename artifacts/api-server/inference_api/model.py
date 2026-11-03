from __future__ import annotations

import io
import logging
import os
from typing import Any

import torch
from PIL import Image, ImageFile
from torchvision.models import ResNet18_Weights, resnet18

logger = logging.getLogger("inference_api.model")
ImageFile.LOAD_TRUNCATED_IMAGES = False


class ImageClassifier:
    def __init__(self) -> None:
        self.ready = False
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.device_name = str(self.device)
        self.model: Any = None
        self.transforms: Any = None
        self.categories: list[str] = []

    def load(self) -> None:
        thread_count = max(1, int(os.getenv("TORCH_NUM_THREADS", "2")))
        torch.set_num_threads(thread_count)
        weights = ResNet18_Weights.DEFAULT
        model = resnet18(weights=weights)
        model.eval()
        if self.device.type == "cuda":
            model = model.to(memory_format=torch.channels_last)
        self.model = model.to(self.device)
        self.transforms = weights.transforms()
        self.categories = list(weights.meta["categories"])
        self.ready = True
        logger.info("Loaded ResNet-18 on device=%s", self.device_name)

    def predict_batch(
        self,
        image_bytes: list[bytes],
        *,
        top_k: int,
        max_image_pixels: int,
    ) -> list[list[dict[str, Any]]]:
        if not self.ready or self.model is None or self.transforms is None:
            raise RuntimeError("Inference model is not ready.")
        tensors = []
        for raw in image_bytes:
            with Image.open(io.BytesIO(raw)) as image:
                if image.width * image.height > max_image_pixels:
                    raise ValueError("Image dimensions exceed the configured pixel limit.")
                image.load()
                rgb = image.convert("RGB")
                tensors.append(self.transforms(rgb))
        batch = torch.stack(tensors, dim=0)
        if self.device.type == "cuda":
            batch = batch.to(device=self.device, memory_format=torch.channels_last, non_blocking=True)
        else:
            batch = batch.to(device=self.device)
        with torch.inference_mode():
            logits = self.model(batch)
            probabilities = torch.softmax(logits, dim=1)
            scores, indices = torch.topk(probabilities, k=min(top_k, len(self.categories)), dim=1)
        scores_cpu = scores.cpu().tolist()
        indices_cpu = indices.cpu().tolist()
        return [
            [
                {"label": self.categories[index], "score": round(float(score), 6)}
                for score, index in zip(sample_scores, sample_indices)
            ]
            for sample_scores, sample_indices in zip(scores_cpu, indices_cpu)
        ]
